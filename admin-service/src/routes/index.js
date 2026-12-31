const express = require("express");
const stationRoutes = require("./station.route");
const trainRoutes = require("./train.route");
const scheduleRoutes = require("./schedule.route");

const router = express.Router();

router.get("/admin/health", (req, res) => {
  res.status(200).json({ message: "admin-service ok" });
});

router.use("/admin/stations", stationRoutes);
router.use("/admin/trains", trainRoutes);
router.use("/admin/schedules", scheduleRoutes);

module.exports = router;
