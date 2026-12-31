const KafkaClient = require("../../utils/kafka");
const PrismaDB = require("../../configs/prisma");
const RedisClient = require("../../configs/redis");
const logger = require("../../configs/logger");
const { CONSUME_TOPICS } = require("../../utils/constants");

const redis = RedisClient.getInstance();

/**
 * Singleton Kafka consumer that syncs train & schedule updates into SeatInventory.
 */
class InventoryConsumer {
  static instance = null;

  constructor() {
    if (InventoryConsumer.instance) {
      return InventoryConsumer.instance;
    }

    this.consumer = null;
    InventoryConsumer.instance = this;
  }

  static getInstance() {
    if (!InventoryConsumer.instance) {
      InventoryConsumer.instance = new InventoryConsumer();
    }
    return InventoryConsumer.instance;
  }

  async handleTrainCreated(train) {
    if (train?.id && Array.isArray(train.seats)) {
      await redis.set(
        `train:seats:${train.id}`,
        JSON.stringify(train.seats),
        "EX",
        86400
      );
      logger.info(`Cached ${train.seats.length} seats for train ${train.id}`);
    }
  }

  async handleScheduleCreated(schedule) {
    if (!schedule?.id || !schedule?.trainId) return;

    const cachedSeats = await redis.get(`train:seats:${schedule.trainId}`);
    if (!cachedSeats) {
      logger.warn(
        `No cached seats found for train ${schedule.trainId} when creating schedule ${schedule.id}`
      );
      return;
    }

    const seats = JSON.parse(cachedSeats);
    const db = PrismaDB.getInstance();

    await db.transaction(async (tx) => {
      for (const seat of seats) {
        await tx.orm.public.SeatInventory.create({
          scheduleId: schedule.id,
          trainId: schedule.trainId,
          seatId: seat.id,
          seatNumber: seat.seatNumber,
          seatType: seat.seatType,
          price: Number(seat.price),
          status: "AVAILABLE",
        });
      }
    });

    await redis.del(`inventory:schedule:${schedule.id}`);
    logger.info(
      `Initialized ${seats.length} SeatInventory rows for schedule ${schedule.id}`
    );
  }

  async handleScheduleDeleted(payload) {
    if (!payload?.id) return;
    const db = PrismaDB.getInstance();
    await db.orm.public.SeatInventory.where({ scheduleId: payload.id }).delete();
    await redis.del(`inventory:schedule:${payload.id}`);
    logger.info(`Deleted SeatInventory for schedule ${payload.id}`);
  }

  async handleEvent(topic, payload) {
    switch (topic) {
      case CONSUME_TOPICS.TRAIN_CREATED:
        await this.handleTrainCreated(payload);
        break;
      case CONSUME_TOPICS.SCHEDULE_CREATED:
        await this.handleScheduleCreated(payload);
        break;
      case CONSUME_TOPICS.SCHEDULE_DELETED:
        await this.handleScheduleDeleted(payload);
        break;
      case CONSUME_TOPICS.SCHEDULE_UPDATED:
        if (payload?.id) {
          await redis.del(`inventory:schedule:${payload.id}`);
        }
        break;
      default:
        logger.warn(`Unhandled topic in InventoryConsumer: ${topic}`);
    }
  }

  async start() {
    this.consumer = await KafkaClient.getConsumer();
    logger.info("InventoryConsumer connected to Kafka");

    await this.consumer.subscribe({
      topics: Object.values(CONSUME_TOPICS),
      fromBeginning: false,
    });

    await this.consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        try {
          const rawValue = message.value ? message.value.toString() : null;
          if (!rawValue) return;

          const payload = JSON.parse(rawValue);
          logger.debug(`InventoryConsumer received "${topic}"`, {
            partition,
            offset: message.offset,
          });

          await this.handleEvent(topic, payload);
        } catch (error) {
          logger.error(`Error processing Kafka event "${topic}":`, {
            error: error.message,
            stack: error.stack,
            partition,
            offset: message.offset,
          });
        }
      },
    });
  }
}

module.exports = InventoryConsumer.getInstance();
