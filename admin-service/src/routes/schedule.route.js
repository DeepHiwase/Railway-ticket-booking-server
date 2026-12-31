const express = require("express");
const {
  createSchedule,
  getAllSchedules,
  updateScheduleStatus,
  deleteSchedule,
} = require("../controllers/schedule.controller");

const router = express.Router();

router.post("/", createSchedule);
router.get("/", getAllSchedules);
router.patch("/:id/status", updateScheduleStatus);
router.delete("/:id", deleteSchedule);

module.exports = router;
