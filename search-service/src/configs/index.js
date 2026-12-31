const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");

const envLocalPath = path.resolve(__dirname, "../../.env");
if (fs.existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath });
}
dotenv.config();

const config = {
  SERVICE_NAME: require("../../package.json").name,
  PORT: Number(process.env.PORT) || 4004,
  NODE_ENV: process.env.NODE_ENV || "development",
  LOG_LEVEL: process.env.LOG_LEVEL || "info",
  DATABASE_URL: process.env.DATABASE_URL || "",
  REDIS_URL: process.env.REDIS_URL || "redis://localhost:6379",
  ELASTICSEARCH_NODE:
    process.env.ELASTICSEARCH_NODE || "http://localhost:9200",
  ELASTICSEARCH_USERNAME: process.env.ELASTICSEARCH_USERNAME || "",
  ELASTICSEARCH_PASSWORD: process.env.ELASTICSEARCH_PASSWORD || "",
  ELASTICSEARCH_API_KEY: process.env.ELASTICSEARCH_API_KEY || "",
  KAFKA_BROKERS: (process.env.KAFKA_BROKERS || "localhost:9092").split(","),
  KAFKA_CLIENT_ID: process.env.KAFKA_CLIENT_ID || "search-service",
  KAFKA_GROUP_ID: process.env.KAFKA_GROUP_ID || "search-service-group",
};

module.exports = config;
