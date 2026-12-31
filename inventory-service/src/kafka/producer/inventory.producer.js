const KafkaClient = require("../../utils/kafka");
const logger = require("../../configs/logger");
const { PRODUCE_TOPICS } = require("../../utils/constants");

/**
 * Singleton Kafka producer for publishing seat inventory events.
 */
class InventoryProducer {
  static instance = null;

  constructor() {
    if (InventoryProducer.instance) {
      return InventoryProducer.instance;
    }

    this.producer = null;
    this.isConnected = false;
    InventoryProducer.instance = this;
  }

  static getInstance() {
    if (!InventoryProducer.instance) {
      InventoryProducer.instance = new InventoryProducer();
    }
    return InventoryProducer.instance;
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

      const result = await this.producer.send({
        topic,
        messages: [
          {
            key: messageKey,
            value: JSON.stringify(value),
            timestamp: Date.now().toString(),
          },
        ],
      });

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

  async publishSeatsLocked(payload) {
    return this.sendMessage(
      PRODUCE_TOPICS.SEATS_LOCKED,
      payload.scheduleId,
      payload
    );
  }

  async publishSeatsConfirmed(payload) {
    return this.sendMessage(
      PRODUCE_TOPICS.SEATS_CONFIRMED,
      payload.scheduleId,
      payload
    );
  }

  async publishSeatsReleased(payload) {
    return this.sendMessage(
      PRODUCE_TOPICS.SEATS_RELEASED,
      payload.scheduleId,
      payload
    );
  }
}

module.exports = InventoryProducer.getInstance();
