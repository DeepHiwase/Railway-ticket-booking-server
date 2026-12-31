const asyncHandler = require("../utils/asyncHandler");
const { BadRequestError } = require("../utils/error");
const stationService = require("../services/station.service");

const createStation = asyncHandler(async (req, res) => {
  const { name, code, city, state } = req.body;

  if (!name || !code || !city || !state) {
    throw new BadRequestError("name, code, city, and state are required");
  }

  const station = await stationService.createStation({
    name,
    code,
    city,
    state,
  });

  res.status(201).json({
    success: true,
    message: "Station created successfully",
    data: station,
  });
});

const getAllStations = asyncHandler(async (req, res) => {
  const stations = await stationService.getAllStations();

  res.status(200).json({
    success: true,
    data: stations,
  });
});

const getStationById = asyncHandler(async (req, res) => {
  const station = await stationService.getStationById(req.params.id);

  res.status(200).json({
    success: true,
    data: station,
  });
});

const updateStation = asyncHandler(async (req, res) => {
  const { name, code, city, state } = req.body;

  if (!name && !code && !city && !state) {
    throw new BadRequestError("At least one field is required to update");
  }

  const station = await stationService.updateStation(req.params.id, {
    name,
    code,
    city,
    state,
  });

  res.status(200).json({
    success: true,
    message: "Station updated successfully",
    data: station,
  });
});

const deleteStation = asyncHandler(async (req, res) => {
  await stationService.deleteStation(req.params.id);

  res.status(200).json({
    success: true,
    message: "Station deleted successfully",
  });
});

module.exports = {
  createStation,
  getAllStations,
  getStationById,
  updateStation,
  deleteStation,
};
