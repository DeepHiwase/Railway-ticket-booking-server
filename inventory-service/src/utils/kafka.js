const { Kafka, logLevel } = require("kafkajs");
const config = require("../configs");
const logger = require("../configs/logger");

/**
 * Singleton wrapper around KafkaJS client, producer, and consumer for inventory-service.
 */
class KafkaClient {
  static instance = null;
  static producer = null;
  static consumer = null;
  static isProducerConnected = false;
  static isConsumerConnected = false;

  constructor() {}

  static getInstance() {
    if (!KafkaClient.instance) {
      KafkaClient.instance = new Kafka({
        clientId: config.KAFKA_CLIENT_ID,
        brokers: config.KAFKA_BROKERS,
        logLevel: logLevel.ERROR,
        retry: {
          initialRetryTime: 100,
          retries: 8,
        },
      });
    }

    return KafkaClient.instance;
  }

  static async getProducer() {
    if (!KafkaClient.producer) {
      const kafka = KafkaClient.getInstance();
      KafkaClient.producer = kafka.producer({
        allowAutoTopicCreation: true,
        transactionTimeout: 30000,
        idempotent: true,
        maxInFlightRequests: 5,
        retry: { retries: 5 },
      });
    }

    if (!KafkaClient.isProducerConnected) {
      await KafkaClient.producer.connect();
      KafkaClient.isProducerConnected = true;
      logger.info("Kafka producer connected");
    }

    return KafkaClient.producer;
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

  static async disconnect() {
    if (KafkaClient.producer && KafkaClient.isProducerConnected) {
      await KafkaClient.producer.disconnect();
      KafkaClient.isProducerConnected = false;
      logger.info("Kafka producer disconnected");
    }

    if (KafkaClient.consumer && KafkaClient.isConsumerConnected) {
      await KafkaClient.consumer.disconnect();
      KafkaClient.isConsumerConnected = false;
      logger.info("Kafka consumer disconnected");
    }
  }
}

const shutdown = async (signal) => {
  logger.info(`Received ${signal}, disconnecting Kafka clients...`);
  try {
    await KafkaClient.disconnect();
    process.exit(0);
  } catch (error) {
    logger.error("Error disconnecting Kafka clients:", error);
    process.exit(1);
  }
};

process.once("SIGTERM", () => shutdown("SIGTERM"));
process.once("SIGINT", () => shutdown("SIGINT"));

module.exports = KafkaClient;
