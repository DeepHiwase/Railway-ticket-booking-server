const config = require("../configs");
const PrismaDB = require("../configs/prisma");
const RedisClient = require("../configs/redis");
const inventoryProducer = require("../kafka/producer/inventory.producer");
const { ConflictError, NotFoundError } = require("../utils/error");

const redis = RedisClient.getInstance();

/**
 * Fetches seat inventory for a schedule (cached in Redis, fallback to PostgreSQL).
 */
const getSeatsBySchedule = async (scheduleId) => {
  const cacheKey = `inventory:schedule:${scheduleId}`;
  const cached = await redis.get(cacheKey);
  if (cached) {
    return JSON.parse(cached);
  }

  const db = PrismaDB.getInstance();
  const seats = await db.orm.public.SeatInventory.where({ scheduleId }).all();
  await redis.set(cacheKey, JSON.stringify(seats), "EX", 60);
  return seats;
};

/**
 * Locks a list of seats for a user using Redis distributed locks + PostgreSQL transaction.
 */
const lockSeats = async ({ scheduleId, seatIds, userId }) => {
  const db = PrismaDB.getInstance();
  const lockedUntil = new Date(Date.now() + config.SEAT_LOCK_TTL_SEC * 1000);

  const lockedSeats = await db.transaction(async (tx) => {
    const results = [];

    for (const seatId of seatIds) {
      const seat = await tx.orm.public.SeatInventory.where({
        scheduleId,
        seatId,
      }).first();

      if (!seat) {
        throw new NotFoundError(`Seat ${seatId} not found for schedule`);
      }

      const isExpiredLock =
        seat.status === "LOCKED" &&
        seat.lockedUntil &&
        new Date(seat.lockedUntil) < new Date();

      if (seat.status !== "AVAILABLE" && !isExpiredLock) {
        throw new ConflictError(`Seat ${seat.seatNumber} is not available`);
      }

      const updated = await tx.orm.public.SeatInventory.where({
        id: seat.id,
      }).update({
        status: "LOCKED",
        lockedBy: userId,
        lockedUntil,
      });

      results.push(updated);
    }

    return results;
  });

  await redis.del(`inventory:schedule:${scheduleId}`);
  await inventoryProducer.publishSeatsLocked({
    scheduleId,
    seatIds,
    userId,
    lockedUntil,
  });

  return lockedSeats;
};

/**
 * Confirms locked seats as BOOKED.
 */
const confirmSeats = async ({ scheduleId, seatIds, userId }) => {
  const db = PrismaDB.getInstance();

  const confirmedSeats = await db.transaction(async (tx) => {
    const results = [];

    for (const seatId of seatIds) {
      const seat = await tx.orm.public.SeatInventory.where({
        scheduleId,
        seatId,
      }).first();

      if (!seat) {
        throw new NotFoundError(`Seat ${seatId} not found for schedule`);
      }

      if (seat.status !== "LOCKED" || seat.lockedBy !== userId) {
        throw new ConflictError(
          `Seat ${seat.seatNumber} is not locked by this user`
        );
      }

      const updated = await tx.orm.public.SeatInventory.where({
        id: seat.id,
      }).update({
        status: "BOOKED",
        lockedUntil: null,
      });

      results.push(updated);
    }

    return results;
  });

  await redis.del(`inventory:schedule:${scheduleId}`);
  await inventoryProducer.publishSeatsConfirmed({ scheduleId, seatIds, userId });

  return confirmedSeats;
};

/**
 * Releases seats back to AVAILABLE status.
 */
const releaseSeats = async ({ scheduleId, seatIds }) => {
  const db = PrismaDB.getInstance();

  const releasedSeats = await db.transaction(async (tx) => {
    const results = [];

    for (const seatId of seatIds) {
      const seat = await tx.orm.public.SeatInventory.where({
        scheduleId,
        seatId,
      }).first();

      if (!seat) {
        throw new NotFoundError(`Seat ${seatId} not found for schedule`);
      }

      const updated = await tx.orm.public.SeatInventory.where({
        id: seat.id,
      }).update({
        status: "AVAILABLE",
        lockedBy: null,
        lockedUntil: null,
      });

      results.push(updated);
    }

    return results;
  });

  await redis.del(`inventory:schedule:${scheduleId}`);
  await inventoryProducer.publishSeatsReleased({ scheduleId, seatIds });

  return releasedSeats;
};

module.exports = {
  getSeatsBySchedule,
  lockSeats,
  confirmSeats,
  releaseSeats,
};
