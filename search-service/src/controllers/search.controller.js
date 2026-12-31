const asyncHandler = require("../utils/asyncHandler");
const searchService = require("../services/search.service");

const searchStations = asyncHandler(async (req, res) => {
  const { q } = req.query;
  const stations = await searchService.searchStations(q);

  res.status(200).json({
    success: true,
    data: stations,
  });
});

const searchTrains = asyncHandler(async (req, res) => {
  const { q } = req.query;
  const trains = await searchService.searchTrains(q);

  res.status(200).json({
    success: true,
    data: trains,
  });
});

module.exports = {
  searchStations,
  searchTrains,
};
