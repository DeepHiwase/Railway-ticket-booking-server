const express = require("express");
const bookingRoutes = require("./booking.route");

const router = express.Router();

router.get("/bookings/health", (req, res) => {
  res.status(200).json({ message: "booking-service ok" });
});

router.use("/bookings", bookingRoutes);

module.exports = router;
