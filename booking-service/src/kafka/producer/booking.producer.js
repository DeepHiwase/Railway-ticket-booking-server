const KafkaClient = require("../../utils/kafka");
const logger = require("../../configs/logger");
const { TOPICS } = require("../../utils/constants");

/**
 * Singleton Kafka producer for publishing booking lifecycle events.
 */
class BookingProducer {
  static instance = null;

  constructor() {
    if (BookingProducer.instance) {
      return BookingProducer.instance;
    }

    this.producer = null;
    this.isConnected = false;
    BookingProducer.instance = this;
  }

  static getInstance() {
    if (!BookingProducer.instance) {
      BookingProducer.instance = new BookingProducer();
    }
    return BookingProducer.instance;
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

  async publishBookingCreated(booking) {
    return this.sendMessage(TOPICS.BOOKING_CREATED, booking.id, booking);
  }

  async publishBookingConfirmed(booking) {
    return this.sendMessage(TOPICS.BOOKING_CONFIRMED, booking.id, booking);
  }

  async publishBookingCancelled(booking) {
    return this.sendMessage(TOPICS.BOOKING_CANCELLED, booking.id, booking);
  }
}

module.exports = BookingProducer.getInstance();
