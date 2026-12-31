const Redis = require("ioredis");
const config = require("./index");
const logger = require("./logger");

/**
 * Singleton wrapper around ioredis client.
 */
class RedisClient {
  static instance = null;
  static isConnected = false;

  constructor() {}

  static getInstance() {
    if (!RedisClient.instance) {
      RedisClient.instance = new Redis(config.REDIS_URL, {
        retryStrategy: (times) => {
          const delay = Math.min(times * 50, 2000);
          return delay;
        },
        maxRetriesPerRequest: 3,
        enableOfflineQueue: false,
        commandTimeout: 2000,
      });

      RedisClient.setupEventListeners();
    }

    return RedisClient.instance;
  }

  static setupEventListeners() {
    RedisClient.instance.on("connect", () => {
      logger.info("Redis client connecting...");
    });

    RedisClient.instance.on("ready", () => {
      RedisClient.isConnected = true;
      logger.info("Redis client ready and connected");
    });

    RedisClient.instance.on("error", (err) => {
      RedisClient.isConnected = false;
      logger.error("Redis client error:", err);
    });

    RedisClient.instance.on("close", () => {
      RedisClient.isConnected = false;
      logger.warn("Redis connection closed");
    });

    RedisClient.instance.on("reconnecting", (delay) => {
      logger.info(`Redis client reconnecting in ${delay}ms...`);
    });

    RedisClient.instance.on("end", () => {
      RedisClient.isConnected = false;
      logger.warn("Redis connection ended");
    });
  }
}

module.exports = RedisClient;
