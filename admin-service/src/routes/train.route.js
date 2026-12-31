const express = require("express");
const {
  createTrain,
  getAllTrains,
  getTrainById,
  updateTrain,
  deleteTrain,
  addSeats,
  createRoute,
} = require("../controllers/train.controller");

const router = express.Router();

router.post("/", createTrain);
router.get("/", getAllTrains);
router.get("/:id", getTrainById);
router.put("/:id", updateTrain);
router.delete("/:id", deleteTrain);
router.post("/:trainId/seats", addSeats);
router.post("/:trainId/route", createRoute);

module.exports = router;
