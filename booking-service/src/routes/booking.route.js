const express = require("express");
const {
  createBooking,
  confirmBooking,
  cancelBooking,
  getUserBookings,
  getBookingById,
  getBookingByPnr,
} = require("../controllers/booking.controller");

const router = express.Router();

router.post("/", createBooking);
router.get("/", getUserBookings);
router.get("/pnr/:pnr", getBookingByPnr);
router.get("/:id", getBookingById);
router.post("/:id/confirm", confirmBooking);
router.post("/:id/cancel", cancelBooking);

module.exports = router;
