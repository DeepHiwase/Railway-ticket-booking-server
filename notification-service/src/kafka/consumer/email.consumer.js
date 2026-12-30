const KafkaClient = require("../../utils/kafka");
const logger = require("../../configs/logger");
const { TOPICS } = require("../../utils/constants");
const { sendOtpEmail, sendWelcomeEmail } = require("../../utils/email");

/**
 * Singleton Kafka consumer for processing email notification topics.
 */
class EmailConsumer {
  static instance = null;

  constructor() {
    if (EmailConsumer.instance) {
      return EmailConsumer.instance;
    }

    this.consumer = null;
    EmailConsumer.instance = this;
  }

  static getInstance() {
    if (!EmailConsumer.instance) {
      EmailConsumer.instance = new EmailConsumer();
    }
    return EmailConsumer.instance;
  }

  async start() {
    this.consumer = await KafkaClient.getConsumer();
    logger.info("EmailConsumer connected to Kafka");

    await this.consumer.subscribe({
      topics: Object.values(TOPICS),
      fromBeginning: false,
    });

    await this.consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        try {
          const rawValue = message.value ? message.value.toString() : null;
          if (!rawValue) {
            logger.warn(`Empty Kafka message on topic "${topic}"`);
            return;
          }

          const payload = JSON.parse(rawValue);
          logger.debug(`Received Kafka message on topic "${topic}"`, {
            partition,
            offset: message.offset,
          });

          switch (topic) {
            case TOPICS.OTP_EMAIL:
              await sendOtpEmail(payload.email, payload.otp);
              break;
            case TOPICS.WELCOME_EMAIL:
              await sendWelcomeEmail(payload.email, payload.firstName);
              break;
            default:
              logger.warn(`Unhandled topic in EmailConsumer: ${topic}`);
          }
        } catch (error) {
          logger.error(`Error handling Kafka message on topic "${topic}":`, {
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

module.exports = EmailConsumer.getInstance();
