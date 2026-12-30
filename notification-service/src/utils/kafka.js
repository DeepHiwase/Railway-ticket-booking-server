const { Kafka, logLevel } = require("kafkajs");

const config = require("../configs");
const logger = require("../configs/logger");

/**
 * Singleton wrapper around KafkaJS client and consumer for notification-service.
 */
class KafkaClient {
  static instance = null;
  static consumer = null;
  static isConsumerConnected = false;

  constructor() {}

  static getInstance() {
    if (!KafkaClient.instance) {
      KafkaClient.instance = new Kafka({
        clientId: config.KAFKA_CLIENT_ID,
        brokers: config.KAFKA_BROKERS,
        logLevel: logLevel.ERROR,
        retry: {
          initialRetryTime: 300,
          retries: 10,
          maxRetryTime: 30000,
          multiplier: 2,
        },
      });
    }

    return KafkaClient.instance;
  }

  static async getConsumer(groupId = config.KAFKA_GROUP_ID) {
    if (!KafkaClient.consumer) {
      const kafka = KafkaClient.getInstance();
      KafkaClient.consumer = kafka.consumer({ groupId });
    }

    if (!KafkaClient.isConsumerConnected) {
      await KafkaClient.consumer.connect();
      KafkaClient.isConsumerConnected = true;
      logger.info("Kafka consumer connected");
    }

    return KafkaClient.consumer;
  }

  static async consume(topics, messageHandler) {
    const consumer = await KafkaClient.getConsumer();
    await consumer.subscribe({ topics, fromBeginning: false });

    await consumer.run({
      eachMessage: async ({ topic, partition, message }) => {
        try {
          const rawValue = message.value ? message.value.toString() : null;
          const payload = rawValue ? JSON.parse(rawValue) : null;
          await messageHandler(topic, payload, { partition, offset: message.offset });
        } catch (error) {
          logger.error(`Error processing Kafka message on topic "${topic}":`, error);
        }
      },
    });

    logger.info(`Kafka consumer subscribed to topics: ${topics.join(", ")}`);
  }

  static async disconnect() {
    if (KafkaClient.consumer && KafkaClient.isConsumerConnected) {
      await KafkaClient.consumer.disconnect();
      KafkaClient.isConsumerConnected = false;
      logger.info("Kafka consumer disconnected");
    }
  }
}

const shutdown = async (signal) => {
  logger.info(`Received ${signal}, disconnecting Kafka consumer...`);
  try {
    await KafkaClient.disconnect();
    process.exit(0);
  } catch (error) {
    logger.error("Error disconnecting Kafka consumer:", error);
    process.exit(1);
  }
};

process.once("SIGTERM", () => shutdown("SIGTERM"));
process.once("SIGINT", () => shutdown("SIGINT"));

module.exports = KafkaClient;
