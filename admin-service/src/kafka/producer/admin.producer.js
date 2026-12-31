const KafkaClient = require("../../utils/kafka");
const logger = require("../../configs/logger");

const TOPICS = {
  TRAIN_CREATED: "admin.train.created",
  TRAIN_UPDATED: "admin.train.updated",
  TRAIN_DELETED: "admin.train.deleted",
  STATION_CREATED: "admin.station.created",
  STATION_UPDATED: "admin.station.updated",
  STATION_DELETED: "admin.station.deleted",
  ROUTE_CREATED: "admin.route.created",
  ROUTE_UPDATED: "admin.route.updated",
  ROUTE_DELETED: "admin.route.deleted",
  SCHEDULE_CREATED: "admin.schedule.created",
  SCHEDULE_UPDATED: "admin.schedule.updated",
  SCHEDULE_DELETED: "admin.schedule.deleted",
};

/**
 * Singleton Kafka producer for publishing admin domain events.
 */
class AdminProducer {
  static instance = null;

  constructor() {
    if (AdminProducer.instance) {
      return AdminProducer.instance;
    }

    this.producer = null;
    this.isConnected = false;
    AdminProducer.instance = this;
  }

  static getInstance() {
    if (!AdminProducer.instance) {
      AdminProducer.instance = new AdminProducer();
    }
    return AdminProducer.instance;
  }

  async connect() {
    this.producer = await KafkaClient.getProducer();
    this.isConnected = true;
  }

  async sendMessage(topic, key, value) {
    const messageKey = key || `${topic}-${Date.now()}`;

    try {
      if (!this.isConnected || !this.producer) {
        await this.connect();
      }

      const message = {
        topic,
        messages: [
          {
            key: messageKey,
            value: JSON.stringify(value),
            timestamp: Date.now().toString(),
          },
        ],
      };

      const result = await this.producer.send(message);
      logger.info(`Message sent to kafka topic ${topic}`, {
        key: messageKey,
        partition: result[0].partition,
        offset: result[0].offset,
      });

      return result;
    } catch (error) {
      logger.error(`Failed to send message to kafka topic ${topic}`, {
        error: error.message,
        stack: error.stack,
        key: messageKey,
      });
      throw error;
    }
  }

  async publishStationCreated(station) {
    return this.sendMessage(TOPICS.STATION_CREATED, station.id, station);
  }

  async publishStationUpdated(station) {
    return this.sendMessage(TOPICS.STATION_UPDATED, station.id, station);
  }

  async publishStationDeleted(stationId) {
    return this.sendMessage(TOPICS.STATION_DELETED, stationId, { id: stationId });
  }

  async publishTrainCreated(train) {
    return this.sendMessage(TOPICS.TRAIN_CREATED, train.id, train);
  }

  async publishTrainUpdated(train) {
    return this.sendMessage(TOPICS.TRAIN_UPDATED, train.id, train);
  }

  async publishTrainDeleted(trainId) {
    return this.sendMessage(TOPICS.TRAIN_DELETED, trainId, { id: trainId });
  }

  async publishRouteCreated(route) {
    return this.sendMessage(TOPICS.ROUTE_CREATED, route.id, route);
  }

  async publishRouteUpdated(route) {
    return this.sendMessage(TOPICS.ROUTE_UPDATED, route.id, route);
  }

  async publishRouteDeleted(routeId) {
    return this.sendMessage(TOPICS.ROUTE_DELETED, routeId, { id: routeId });
  }

  async publishScheduleCreated(schedule) {
    return this.sendMessage(TOPICS.SCHEDULE_CREATED, schedule.id, schedule);
  }

  async publishScheduleUpdated(schedule) {
    return this.sendMessage(TOPICS.SCHEDULE_UPDATED, schedule.id, schedule);
  }

  async publishScheduleDeleted(scheduleId) {
    return this.sendMessage(TOPICS.SCHEDULE_DELETED, scheduleId, {
      id: scheduleId,
    });
  }
}

module.exports = {
  adminProducer: AdminProducer.getInstance(),
  TOPICS,
};
