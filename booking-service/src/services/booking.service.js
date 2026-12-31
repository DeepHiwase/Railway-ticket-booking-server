const crypto = require("crypto");
const config = require("../configs");
const PrismaDB = require("../configs/prisma");
const bookingProducer = require("../kafka/producer/booking.producer");
const {
  BadRequestError,
  ConflictError,
  NotFoundError,
} = require("../utils/error");

const generatePnr = () => {
  return String(crypto.randomInt(1000000000, 9999999999));
};

const callInventoryService = async (path, body) => {
  const response = await fetch(`${config.INVENTORY_SERVICE_URL}/api/v1/inventory${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new ConflictError(data.message || "Inventory operation failed");
  }
  return data;
};

/**
 * Locks seats in inventory-service, creates a PENDING booking + passengers, and emits BOOKING_CREATED.
 */
const createBooking = async ({ userId, scheduleId, trainId, passengers }) => {
  const seatIds = passengers.map((p) => p.seatId);

  const lockResult = await callInventoryService("/lock", {
    scheduleId,
    seatIds,
    userId,
  });

  const lockedSeats = lockResult.data || [];
  const totalAmount = lockedSeats.reduce(
    (sum, seat) => sum + Number(seat.price || 0),
    0
  );

  const seatMap = new Map(lockedSeats.map((s) => [s.seatId, s]));
  const pnr = generatePnr();
  const db = PrismaDB.getInstance();

  const booking = await db.transaction(async (tx) => {
    const createdBooking = await tx.orm.public.Booking.create({
      pnr,
      userId,
      scheduleId,
      trainId,
      totalAmount,
      status: "PENDING",
    });

    const createdPassengers = [];
    for (const p of passengers) {
      const seatInfo = seatMap.get(p.seatId);
      const passenger = await tx.orm.public.Passenger.create({
        bookingId: createdBooking.id,
        name: p.name.trim(),
        age: Number(p.age),
        gender: p.gender,
        seatId: p.seatId,
        seatNumber: seatInfo ? seatInfo.seatNumber : p.seatNumber || "",
      });
      createdPassengers.push(passenger);
    }

    return { ...createdBooking, passengers: createdPassengers };
  });

  await bookingProducer.publishBookingCreated(booking);
  return booking;
};

/**
 * Confirms locked seats in inventory-service and marks booking as CONFIRMED.
 */
const confirmBooking = async (id, userId) => {
  const db = PrismaDB.getInstance();
  const booking = await db.orm.public.Booking.where({ id })
    .include("passengers")
    .first();

  if (!booking) {
    throw new NotFoundError("Booking not found");
  }
  if (booking.userId !== userId) {
    throw new BadRequestError("You are not authorized to confirm this booking");
  }
  if (booking.status !== "PENDING") {
    throw new ConflictError(`Booking is already ${booking.status}`);
  }

  const seatIds = booking.passengers.map((p) => p.seatId);
  await callInventoryService("/confirm", {
    scheduleId: booking.scheduleId,
    seatIds,
    userId,
  });

  const updated = await db.orm.public.Booking.where({ id }).update({
    status: "CONFIRMED",
  });

  await bookingProducer.publishBookingConfirmed({
    ...updated,
    passengers: booking.passengers,
  });

  return { ...updated, passengers: booking.passengers };
};

/**
 * Releases seats in inventory-service and marks booking as CANCELLED.
 */
const cancelBooking = async (id, userId) => {
  const db = PrismaDB.getInstance();
  const booking = await db.orm.public.Booking.where({ id })
    .include("passengers")
    .first();

  if (!booking) {
    throw new NotFoundError("Booking not found");
  }
  if (booking.userId !== userId) {
    throw new BadRequestError("You are not authorized to cancel this booking");
  }
  if (booking.status === "CANCELLED") {
    throw new ConflictError("Booking is already cancelled");
  }

  const seatIds = booking.passengers.map((p) => p.seatId);
  await callInventoryService("/release", {
    scheduleId: booking.scheduleId,
    seatIds,
  });

  const updated = await db.orm.public.Booking.where({ id }).update({
    status: "CANCELLED",
  });

  await bookingProducer.publishBookingCancelled({
    ...updated,
    passengers: booking.passengers,
  });

  return { ...updated, passengers: booking.passengers };
};

const getUserBookings = async (userId) => {
  const db = PrismaDB.getInstance();
  return db.orm.public.Booking.where({ userId }).include("passengers").all();
};

const getBookingById = async (id) => {
  const db = PrismaDB.getInstance();
  const booking = await db.orm.public.Booking.where({ id })
    .include("passengers")
    .first();

  if (!booking) {
    throw new NotFoundError("Booking not found");
  }
  return booking;
};

const getBookingByPnr = async (pnr) => {
  const db = PrismaDB.getInstance();
  const booking = await db.orm.public.Booking.where({ pnr })
    .include("passengers")
    .first();

  if (!booking) {
    throw new NotFoundError("Booking not found for this PNR");
  }
  return booking;
};

module.exports = {
  createBooking,
  confirmBooking,
  cancelBooking,
  getUserBookings,
  getBookingById,
  getBookingByPnr,
};
