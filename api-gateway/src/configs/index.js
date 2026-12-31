require("dotenv").config();

const config = {
  SERVICE_NAME: require("../../package.json").name,
  PORT: Number(process.env.PORT) || 4000,
  NODE_ENV: process.env.NODE_ENV || "development",
  LOG_LEVEL: process.env.LOG_LEVEL || "info",
  REDIS_URL: process.env.REDIS_URL || "redis://localhost:6379",
  ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS || "http://localhost:3000",
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || "",
  GATEWAY_INTERNAL_SECRET: process.env.GATEWAY_INTERNAL_SECRET || "",
  RATE_LIMIT_WINDOW_SEC: Number(process.env.RATE_LIMIT_WINDOW_SEC) || 60,
  RATE_LIMIT_MAX_REQUESTS: Number(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  USER_SERVICE_URL: process.env.USER_SERVICE_URL || "http://127.0.0.1:4001",
  NOTIFICATION_SERVICE_URL:
    process.env.NOTIFICATION_SERVICE_URL || "http://127.0.0.1:4002",
  ADMIN_SERVICE_URL: process.env.ADMIN_SERVICE_URL || "http://127.0.0.1:4003",
  ADMIN_USER_IDS: new Set(
    (process.env.ADMIN_USER_IDS || "").split(",").map((id) => id.trim()).filter(Boolean)
  ),
};

module.exports = config;
