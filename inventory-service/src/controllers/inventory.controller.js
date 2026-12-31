const asyncHandler = require("../utils/asyncHandler");
const { BadRequestError } = require("../utils/error");
const inventoryService = require("../services/inventory.service");

const getSeatsBySchedule = asyncHandler(async (req, res) => {
  const seats = await inventoryService.getSeatsBySchedule(
    req.params.scheduleId
  );

  res.status(200).json({
    success: true,
    data: seats,
  });
});

const lockSeats = asyncHandler(async (req, res) => {
  const { scheduleId, seatIds, userId } = req.body;

  if (!scheduleId || !Array.isArray(seatIds) || seatIds.length === 0 || !userId) {
    throw new BadRequestError(
      "scheduleId, seatIds (non-empty array), and userId are required"
    );
  }

  const locked = await inventoryService.lockSeats({
    scheduleId,
    seatIds,
    userId,
  });

  res.status(200).json({
    success: true,
    message: "Seats locked successfully",
    data: locked,
  });
});

const confirmSeats = asyncHandler(async (req, res) => {
  const { scheduleId, seatIds, userId } = req.body;

  if (!scheduleId || !Array.isArray(seatIds) || seatIds.length === 0 || !userId) {
    throw new BadRequestError(
      "scheduleId, seatIds (non-empty array), and userId are required"
    );
  }

  const confirmed = await inventoryService.confirmSeats({
    scheduleId,
    seatIds,
    userId,
  });

  res.status(200).json({
    success: true,
    message: "Seats confirmed successfully",
    data: confirmed,
  });
});

const releaseSeats = asyncHandler(async (req, res) => {
  const { scheduleId, seatIds } = req.body;

  if (!scheduleId || !Array.isArray(seatIds) || seatIds.length === 0) {
    throw new BadRequestError(
      "scheduleId and seatIds (non-empty array) are required"
    );
  }

  const released = await inventoryService.releaseSeats({
    scheduleId,
    seatIds,
  });

  res.status(200).json({
    success: true,
    message: "Seats released successfully",
    data: released,
  });
});

module.exports = {
  getSeatsBySchedule,
  lockSeats,
  confirmSeats,
  releaseSeats,
};
