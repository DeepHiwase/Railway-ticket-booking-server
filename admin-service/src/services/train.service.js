const PrismaDB = require("../configs/prisma");
const logger = require("../configs/logger");
const { adminProducer } = require("../kafka/producer/admin.producer");
const {
  ConflictError,
  NotFoundError,
  BadRequestError,
} = require("../utils/error");

const VALID_SEAT_TYPES = ["LOWER", "MIDDLE", "UPPER", "SIDE_UPPER", "SIDE_LOWER"];

/**
 * Creates a new train (with optional initial seats) and publishes TRAIN_CREATED to Kafka.
 */
const createTrain = async ({
  trainNumber,
  trainName,
  coachName,
  totalSeats,
  seats = [],
}) => {
  const normalizedNumber = trainNumber.trim().toUpperCase();
  const db = PrismaDB.getInstance();

  const existing = await db.orm.public.Train.where({
    trainNumber: normalizedNumber,
  }).first();

  if (existing) {
    throw new ConflictError(
      `Train with number "${normalizedNumber}" already exists`
    );
  }

  const train = await db.transaction(async (tx) => {
    const createdTrain = await tx.orm.public.Train.create({
      trainNumber: normalizedNumber,
      trainName: trainName.trim(),
      coachName: coachName.trim(),
      totalSeats: Number(totalSeats),
    });

    for (const seat of seats) {
      if (!VALID_SEAT_TYPES.includes(seat.seatType)) {
        throw new BadRequestError(`Invalid seatType: ${seat.seatType}`);
      }
      await tx.orm.public.Seat.create({
        trainId: createdTrain.id,
        seatNumber: String(seat.seatNumber).trim(),
        seatType: seat.seatType,
        price: Number(seat.price),
      });
    }

    return createdTrain;
  });

  await adminProducer.publishTrainCreated(train);
  logger.info(`Train created and published to Kafka: ${train.trainNumber}`);

  return train;
};

/**
 * Lists all trains.
 */
const getAllTrains = async () => {
  const db = PrismaDB.getInstance();
  return db.orm.public.Train.all();
};

/**
 * Fetches a train by ID with its seats and route.
 */
const getTrainById = async (id) => {
  const db = PrismaDB.getInstance();
  const train = await db.orm.public.Train.where({ id })
    .include("seats")
    .include("route", (r) => r.include("routeStations"))
    .first();

  if (!train) {
    throw new NotFoundError("Train not found");
  }

  return train;
};

/**
 * Updates train details and publishes TRAIN_UPDATED to Kafka.
 */
const updateTrain = async (id, { trainName, coachName, totalSeats }) => {
  const db = PrismaDB.getInstance();
  const updated = await db.orm.public.Train.where({ id }).updateFirst({
    ...(trainName && { trainName: trainName.trim() }),
    ...(coachName && { coachName: coachName.trim() }),
    ...(totalSeats !== undefined && { totalSeats: Number(totalSeats) }),
  });
  if (!updated) {
    throw new NotFoundError("Train not found");
  }

  await adminProducer.publishTrainUpdated(updated);
  return updated;
};

/**
 * Deletes a train and publishes TRAIN_DELETED to Kafka.
 */
const deleteTrain = async (id) => {
  const db = PrismaDB.getInstance();
  const deleted = await db.orm.public.Train.where({ id }).deleteAndCount();
  if (!deleted) {
    throw new NotFoundError("Train not found");
  }

  await adminProducer.publishTrainDeleted(id);
};

/**
 * Adds seats to an existing train.
 */
const addSeats = async (trainId, seats) => {
  const db = PrismaDB.getInstance();
  const train = await db.orm.public.Train.where({ id: trainId }).first();

  if (!train) {
    throw new NotFoundError("Train not found");
  }

  const createdSeats = await db.transaction(async (tx) => {
    const results = [];
    for (const seat of seats) {
      if (!VALID_SEAT_TYPES.includes(seat.seatType)) {
        throw new BadRequestError(`Invalid seatType: ${seat.seatType}`);
      }
      const created = await tx.orm.public.Seat.create({
        trainId,
        seatNumber: String(seat.seatNumber).trim(),
        seatType: seat.seatType,
        price: Number(seat.price),
      });
      results.push(created);
    }
    return results;
  });

  return createdSeats;
};

/**
 * Creates a route with ordered stops (RouteStation) for a train and publishes ROUTE_CREATED.
 */
const createRoute = async (trainId, stops) => {
  const db = PrismaDB.getInstance();
  const train = await db.orm.public.Train.where({ id: trainId }).first();

  if (!train) {
    throw new NotFoundError("Train not found");
  }

  const existingRoute = await db.orm.public.Route.where({ trainId }).first();
  if (existingRoute) {
    throw new ConflictError("Route already exists for this train");
  }

  const stationIds = new Set();
  const sequenceNumbers = new Set();

  for (const stop of stops) {
    if (
      !stop.stationId ||
      stop.sequenceNumber === undefined ||
      stop.distanceFromOrigin === undefined
    ) {
      throw new BadRequestError(
        "Each stop must include stationId, sequenceNumber, and distanceFromOrigin"
      );
    }

    const seq = Number(stop.sequenceNumber);
    if (!Number.isInteger(seq) || seq < 1) {
      throw new BadRequestError(`Invalid sequenceNumber: ${stop.sequenceNumber}`);
    }

    if (stationIds.has(stop.stationId)) {
      throw new BadRequestError(`Duplicate stationId in route: ${stop.stationId}`);
    }
    if (sequenceNumbers.has(seq)) {
      throw new BadRequestError(`Duplicate sequenceNumber in route: ${seq}`);
    }

    stationIds.add(stop.stationId);
    sequenceNumbers.add(seq);
  }

  const uniqueStationIds = [...stationIds];
  const foundStations = await Promise.all(
    uniqueStationIds.map((id) => db.orm.public.Station.where({ id }).first())
  );
  const missingIds = uniqueStationIds.filter((_, idx) => !foundStations[idx]);

  if (missingIds.length > 0) {
    throw new NotFoundError(`Stations not found: ${missingIds.join(", ")}`);
  }

  const route = await db.transaction(async (tx) => {
    const createdRoute = await tx.orm.public.Route.create({ trainId });

    for (const stop of stops) {
      await tx.orm.public.RouteStation.create({
        routeId: createdRoute.id,
        stationId: stop.stationId,
        sequenceNumber: Number(stop.sequenceNumber),
        arrivalTime: stop.arrivalTime || null,
        departureTime: stop.departureTime || null,
        distanceFromOrigin: Number(stop.distanceFromOrigin),
      });
    }

    return createdRoute;
  });

  await adminProducer.publishRouteCreated({ ...route, stops });
  return route;
};

module.exports = {
  createTrain,
  getAllTrains,
  getTrainById,
  updateTrain,
  deleteTrain,
  addSeats,
  createRoute,
};
