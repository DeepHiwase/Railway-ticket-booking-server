const asyncHandler = require("../utils/asyncHandler");
const { BadRequestError } = require("../utils/error");
const trainService = require("../services/train.service");

const createTrain = asyncHandler(async (req, res) => {
  const { trainNumber, trainName, coachName, totalSeats, seats } = req.body;

  if (!trainNumber || !trainName || !coachName || !totalSeats) {
    throw new BadRequestError(
      "trainNumber, trainName, coachName, and totalSeats are required"
    );
  }

  const train = await trainService.createTrain({
    trainNumber,
    trainName,
    coachName,
    totalSeats,
    seats,
  });

  res.status(201).json({
    success: true,
    message: "Train created successfully",
    data: train,
  });
});

const getAllTrains = asyncHandler(async (req, res) => {
  const trains = await trainService.getAllTrains();

  res.status(200).json({
    success: true,
    data: trains,
  });
});

const getTrainById = asyncHandler(async (req, res) => {
  const train = await trainService.getTrainById(req.params.id);

  res.status(200).json({
    success: true,
    data: train,
  });
});

const updateTrain = asyncHandler(async (req, res) => {
  const { trainName, coachName, totalSeats } = req.body;

  if (!trainName && !coachName && totalSeats === undefined) {
    throw new BadRequestError("At least one field is required to update");
  }

  const train = await trainService.updateTrain(req.params.id, {
    trainName,
    coachName,
    totalSeats,
  });

  res.status(200).json({
    success: true,
    message: "Train updated successfully",
    data: train,
  });
});

const deleteTrain = asyncHandler(async (req, res) => {
  await trainService.deleteTrain(req.params.id);

  res.status(200).json({
    success: true,
    message: "Train deleted successfully",
  });
});

const addSeats = asyncHandler(async (req, res) => {
  const { seats } = req.body;

  if (!Array.isArray(seats) || seats.length === 0) {
    throw new BadRequestError("seats array is required");
  }

  const createdSeats = await trainService.addSeats(req.params.trainId, seats);

  res.status(201).json({
    success: true,
    message: "Seats added successfully",
    data: createdSeats,
  });
});

const createRoute = asyncHandler(async (req, res) => {
  const { stops } = req.body;

  if (!Array.isArray(stops) || stops.length < 2) {
    throw new BadRequestError("At least 2 stops are required to create a route");
  }

  const route = await trainService.createRoute(req.params.trainId, stops);

  res.status(201).json({
    success: true,
    message: "Route created successfully",
    data: route,
  });
});

module.exports = {
  createTrain,
  getAllTrains,
  getTrainById,
  updateTrain,
  deleteTrain,
  addSeats,
  createRoute,
};
