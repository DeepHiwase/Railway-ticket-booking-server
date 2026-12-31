require("dotenv").config();

const config = {
  SERVICE_NAME: require("../../package.json").name,
  PORT: Number(process.env.PORT) || 4003,
  HOST: process.env.HOST || "127.0.0.1",
  NODE_ENV: process.env.NODE_ENV || "development",
  LOG_LEVEL: process.env.LOG_LEVEL || "info",
  DATABASE_URL: process.env.DATABASE_URL || "",
  REDIS_URL: process.env.REDIS_URL || "redis://localhost:6379",
  GATEWAY_INTERNAL_SECRET: process.env.GATEWAY_INTERNAL_SECRET || "",
  KAFKA_BROKERS: (process.env.KAFKA_BROKERS || "localhost:9092").split(","),
  KAFKA_CLIENT_ID: process.env.KAFKA_CLIENT_ID || "admin-service",
  KAFKA_GROUP_ID: process.env.KAFKA_GROUP_ID || "admin-service-group",
};

module.exports = config;
