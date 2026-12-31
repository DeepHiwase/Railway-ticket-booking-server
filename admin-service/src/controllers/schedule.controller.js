const asyncHandler = require("../utils/asyncHandler");
const { BadRequestError } = require("../utils/error");
const scheduleService = require("../services/schedule.service");

const createSchedule = asyncHandler(async (req, res) => {
  const { trainId, departureDate } = req.body;

  if (!trainId || !departureDate) {
    throw new BadRequestError("trainId and departureDate are required");
  }

  const schedule = await scheduleService.createSchedule({
    trainId,
    departureDate,
  });

  res.status(201).json({
    success: true,
    message: "Schedule created successfully",
    data: schedule,
  });
});

const getAllSchedules = asyncHandler(async (req, res) => {
  const schedules = await scheduleService.getAllSchedules();

  res.status(200).json({
    success: true,
    data: schedules,
  });
});

const updateScheduleStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;

  if (!status) {
    throw new BadRequestError("status is required");
  }

  const schedule = await scheduleService.updateScheduleStatus(
    req.params.id,
    status
  );

  res.status(200).json({
    success: true,
    message: "Schedule status updated successfully",
    data: schedule,
  });
});

const deleteSchedule = asyncHandler(async (req, res) => {
  await scheduleService.deleteSchedule(req.params.id);

  res.status(200).json({
    success: true,
    message: "Schedule deleted successfully",
  });
});

module.exports = {
  createSchedule,
  getAllSchedules,
  updateScheduleStatus,
  deleteSchedule,
};
