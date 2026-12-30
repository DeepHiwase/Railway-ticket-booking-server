const KafkaClient = require("../../utils/kafka");
const logger = require("../../configs/logger");

const TOPICS = {
  OTP_EMAIL: "notification.send-otp",
  WELCOME_EMAIL: "notification.welcome-email",
};

/**
 * Singleton Kafka producer for publishing notification events.
 */
class NotificationProducer {
  static instance = null;

  constructor() {
    if (NotificationProducer.instance) {
      return NotificationProducer.instance;
    }

    this.producer = null;
    this.isConnected = false;
    NotificationProducer.instance = this;
  }

  static getInstance() {
    if (!NotificationProducer.instance) {
      NotificationProducer.instance = new NotificationProducer();
    }
    return NotificationProducer.instance;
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

  async sendOtpEmail(email, otp, ttlMinutes = 5) {
    return this.sendMessage(TOPICS.OTP_EMAIL, `otp-${email}`, {
      email,
      otp,
      ttlMinutes,
    });
  }

  async sendWelcomeEmail(email, firstName) {
    return this.sendMessage(TOPICS.WELCOME_EMAIL, `welcome-${email}`, {
      email,
      firstName,
    });
  }
}

module.exports = NotificationProducer.getInstance();
