const logger = require("../configs/logger");
const KafkaClient = require("../utils/kafka");
const { sendEmail, sendOtpEmail, verifyOtpEmail } = require("../utils/email");

const TOPICS = {
  SEND_OTP: "notification.send-otp",
  VERIFY_OTP: "notification.verify-otp",
  EMAIL: "notification.email",
};

/**
 * Routes incoming Kafka notification events to the appropriate email handler.
 */
const handleNotificationEvent = async (topic, payload) => {
  if (!payload) {
    logger.warn(`Received empty payload on topic "${topic}"`);
    return;
  }

  switch (topic) {
    case TOPICS.SEND_OTP:
      await sendOtpEmail(payload.email, payload.otp);
      break;
    case TOPICS.VERIFY_OTP:
      await verifyOtpEmail(payload.email, payload.otp);
      break;
    case TOPICS.EMAIL:
      await sendEmail({
        to: payload.to,
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
      });
      break;
    default:
      logger.warn(`Unhandled notification topic: ${topic}`);
  }
};

/**
 * Starts the Kafka consumer for all notification topics.
 */
const startNotificationConsumer = async () => {
  await KafkaClient.consume(Object.values(TOPICS), handleNotificationEvent);
};

module.exports = {
  TOPICS,
  handleNotificationEvent,
  startNotificationConsumer,
};
