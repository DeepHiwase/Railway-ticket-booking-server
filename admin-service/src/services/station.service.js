const PrismaDB = require("../configs/prisma");
const logger = require("../configs/logger");
const { adminProducer } = require("../kafka/producer/admin.producer");
const { ConflictError, NotFoundError } = require("../utils/error");

/**
 * Creates a new station in PostgreSQL and publishes a STATION_CREATED event to Kafka.
 */
const createStation = async ({ name, code, city, state }) => {
  const normalizedCode = code.trim().toUpperCase();
  const db = PrismaDB.getInstance();

  const existing = await db.orm.public.Station.where({
    code: normalizedCode,
  }).first();

  if (existing) {
    throw new ConflictError(
      `Station with code "${normalizedCode}" already exists`
    );
  }

  const station = await db.orm.public.Station.create({
    name: name.trim(),
    code: normalizedCode,
    city: city.trim(),
    state: state.trim(),
  });

  await adminProducer.publishStationCreated(station);
  logger.info(`Station created and published to Kafka: ${station.code}`);

  return station;
};

/**
 * Lists all stations ordered by name.
 */
const getAllStations = async () => {
  const db = PrismaDB.getInstance();
  return db.orm.public.Station.orderBy((station) => station.name.asc()).all();
};

/**
 * Fetches a single station by ID.
 */
const getStationById = async (id) => {
  const db = PrismaDB.getInstance();
  const station = await db.orm.public.Station.where({ id }).first();

  if (!station) {
    throw new NotFoundError("Station not found");
  }

  return station;
};

/**
 * Updates a station and publishes STATION_UPDATED to Kafka.
 */
const updateStation = async (id, { name, code, city, state }) => {
  const db = PrismaDB.getInstance();
  const updated = await db.orm.public.Station.where({ id }).updateFirst({
    ...(name && { name: name.trim() }),
    ...(code && { code: code.trim().toUpperCase() }),
    ...(city && { city: city.trim() }),
    ...(state && { state: state.trim() }),
  });
  if (!updated) {
    throw new NotFoundError("Station not found");
  }

  await adminProducer.publishStationUpdated(updated);
  return updated;
};

/**
 * Deletes a station and publishes STATION_DELETED to Kafka.
 */
const deleteStation = async (id) => {
  const db = PrismaDB.getInstance();
  const deleted = await db.orm.public.Station.where({ id }).deleteAndCount();
  if (!deleted) {
    throw new NotFoundError("Station not found");
  }
  await adminProducer.publishStationDeleted(id);
};

module.exports = {
  createStation,
  getAllStations,
  getStationById,
  updateStation,
  deleteStation,
};
