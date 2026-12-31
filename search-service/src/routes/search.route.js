const express = require("express");
const {
  searchStations,
  searchTrains,
} = require("../controllers/search.controller");

const router = express.Router();

router.get("/stations", searchStations);
router.get("/trains", searchTrains);

module.exports = router;
