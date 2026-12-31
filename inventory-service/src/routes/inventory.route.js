const express = require("express");
const {
  getSeatsBySchedule,
  lockSeats,
  confirmSeats,
  releaseSeats,
} = require("../controllers/inventory.controller");

const router = express.Router();

router.get("/schedules/:scheduleId/seats", getSeatsBySchedule);
router.post("/lock", lockSeats);
router.post("/confirm", confirmSeats);
router.post("/release", releaseSeats);

module.exports = router;
