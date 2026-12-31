const asyncHandler = require("../utils/asyncHandler");
const { BadRequestError, UnauthorizedError } = require("../utils/error");
const bookingService = require("../services/booking.service");

const getUserId = (req) => {
  const userId = req.headers["x-user-id"] || req.body?.userId;
  if (!userId) {
    throw new UnauthorizedError("User identity is missing", "UNAUTHORIZED");
  }
  return userId;
};

const createBooking = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  const { scheduleId, trainId, passengers } = req.body;

  if (
    !scheduleId ||
    !trainId ||
    !Array.isArray(passengers) ||
    passengers.length === 0
  ) {
    throw new BadRequestError(
      "scheduleId, trainId, and a non-empty passengers array are required"
    );
  }

  for (const p of passengers) {
    if (!p.name || !p.age || !p.gender || !p.seatId) {
      throw new BadRequestError(
        "Each passenger must include name, age, gender, and seatId"
      );
    }
  }

  const booking = await bookingService.createBooking({
    userId,
    scheduleId,
    trainId,
    passengers,
  });

  res.status(201).json({
    success: true,
    message: "Booking created successfully",
    data: booking,
  });
});

const confirmBooking = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  const booking = await bookingService.confirmBooking(req.params.id, userId);

  res.status(200).json({
    success: true,
    message: "Booking confirmed successfully",
    data: booking,
  });
});

const cancelBooking = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  const booking = await bookingService.cancelBooking(req.params.id, userId);

  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: booking,
  });
});

const getUserBookings = asyncHandler(async (req, res) => {
  const userId = getUserId(req);
  const bookings = await bookingService.getUserBookings(userId);

  res.status(200).json({
    success: true,
    data: bookings,
  });
});

const getBookingById = asyncHandler(async (req, res) => {
  const booking = await bookingService.getBookingById(req.params.id);

  res.status(200).json({
    success: true,
    data: booking,
  });
});

const getBookingByPnr = asyncHandler(async (req, res) => {
  const booking = await bookingService.getBookingByPnr(req.params.pnr);

  res.status(200).json({
    success: true,
    data: booking,
  });
});

module.exports = {
  createBooking,
  confirmBooking,
  cancelBooking,
  getUserBookings,
  getBookingById,
  getBookingByPnr,
};
