const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");

const envLocalPath = path.resolve(__dirname, "../../.env.local");
if (fs.existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath });
}
dotenv.config();

const config = {
  SERVICE_NAME: require("../../package.json").name,
  PORT: Number(process.env.PORT) || 4006,
  NODE_ENV: process.env.NODE_ENV || "development",
  LOG_LEVEL: process.env.LOG_LEVEL || "info",
  DATABASE_URL: process.env.DATABASE_URL || "",
  REDIS_URL: process.env.REDIS_URL || "redis://localhost:6379",
  INVENTORY_SERVICE_URL:
    process.env.INVENTORY_SERVICE_URL || "http://127.0.0.1:4005",
  KAFKA_BROKERS: (process.env.KAFKA_BROKERS || "localhost:9092").split(","),
  KAFKA_CLIENT_ID: process.env.KAFKA_CLIENT_ID || "booking-service",
  KAFKA_GROUP_ID: process.env.KAFKA_GROUP_ID || "booking-service-group",
};

module.exports = config;
