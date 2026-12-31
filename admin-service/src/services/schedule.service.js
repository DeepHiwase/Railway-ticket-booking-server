const PrismaDB = require("../configs/prisma");
const logger = require("../configs/logger");
const { adminProducer } = require("../kafka/producer/admin.producer");
const {
  ConflictError,
  NotFoundError,
  BadRequestError,
} = require("../utils/error");

const VALID_STATUSES = ["ACTIVE", "CANCELLED", "COMPLETED"];

/**
 * Creates a train schedule for a departure date and publishes SCHEDULE_CREATED to Kafka.
 */
const createSchedule = async ({ trainId, departureDate }) => {
  const db = PrismaDB.getInstance();
  const train = await db.orm.public.Train.where({ id: trainId }).first();

  if (!train) {
    throw new NotFoundError("Train not found");
  }

  const parsedDate = new Date(departureDate);
  if (Number.isNaN(parsedDate.getTime())) {
    throw new BadRequestError("Invalid departureDate");
  }

  const existing = await db.orm.public.Schedule.where({
    trainId,
    departureDate: parsedDate,
  }).first();

  if (existing) {
    throw new ConflictError(
      "Schedule already exists for this train and departureDate"
    );
  }

  const schedule = await db.orm.public.Schedule.create({
    trainId,
    departureDate: parsedDate,
    status: "ACTIVE",
  });

  await adminProducer.publishScheduleCreated(schedule);
  logger.info(`Schedule created and published to Kafka: ${schedule.id}`);

  return schedule;
};

/**
 * Lists all schedules.
 */
const getAllSchedules = async () => {
  const db = PrismaDB.getInstance();
  return db.orm.public.Schedule.include("train").all();
};

/**
 * Updates schedule status and publishes SCHEDULE_UPDATED to Kafka.
 */
const updateScheduleStatus = async (id, status) => {
  if (!VALID_STATUSES.includes(status)) {
    throw new BadRequestError(
      `Invalid status. Must be one of: ${VALID_STATUSES.join(", ")}`
    );
  }

  const db = PrismaDB.getInstance();
  const updated = await db.orm.public.Schedule.where({ id }).updateFirst({ status });
  if (!updated) {
    throw new NotFoundError("Schedule not found");
  }

  await adminProducer.publishScheduleUpdated(updated);

  return updated;
};

/**
 * Deletes a schedule and publishes SCHEDULE_DELETED to Kafka.
 */
const deleteSchedule = async (id) => {
  const db = PrismaDB.getInstance();
  const deleted = await db.orm.public.Schedule.where({ id }).deleteAndCount();
  if (!deleted) {
    throw new NotFoundError("Schedule not found");
  }

  await adminProducer.publishScheduleDeleted(id);
};

module.exports = {
  createSchedule,
  getAllSchedules,
  updateScheduleStatus,
  deleteSchedule,
};
