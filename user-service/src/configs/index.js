require("dotenv").config();

const config = {
  SERVICE_NAME: require("../../package.json").name,
  PORT: Number(process.env.PORT) || 4001,
  HOST: process.env.HOST || "127.0.0.1",
  NODE_ENV: process.env.NODE_ENV || "development",
  LOG_LEVEL: process.env.LOG_LEVEL || "info",
  DATABASE_URL: process.env.DATABASE_URL || "",
  REDIS_URL: process.env.REDIS_URL || "redis://127.0.0.1:6379",
  SENDGRID_API_KEY: process.env.SENDGRID_API_KEY || "",
  SENDGRID_FROM_EMAIL: process.env.SENDGRID_FROM_EMAIL || "noreply@irctc.com",
  OTP_TTL: Number(process.env.OTP_TTL) || 600,
  SALT_ROUNDS: Number(process.env.SALT_ROUNDS) || 12,
  OTP_RATE_MAX_PER_HOUR: Number(process.env.OTP_RATE_MAX_PER_HOUR) || 5,
  OTP_MAX_VERIFY_ATTEMPTS: Number(process.env.OTP_MAX_VERIFY_ATTEMPTS) || 5,
  HMAC_SECRET: process.env.HMAC_SECRET || "dev_hmac_secret",
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET || "",
  GATEWAY_INTERNAL_SECRET: process.env.GATEWAY_INTERNAL_SECRET || "",
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || "dev_jwt_refresh_secret",
  ACCESS_TOKEN_EXP: process.env.ACCESS_TOKEN_EXP || "15m",
  REFRESH_TOKEN_EXP: process.env.REFRESH_TOKEN_EXP || "7d",
  ACCESS_TOKEN_EXP_SEC: Number(process.env.ACCESS_TOKEN_EXP_SEC) || 900,
  REFRESH_TOKEN_EXP_SEC: Number(process.env.REFRESH_TOKEN_EXP_SEC) || 604800,
  REDIS_USER_TTL: Number(process.env.REDIS_USER_TTL) || 86400,
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || "",
  KAFKA_BROKERS: (process.env.KAFKA_BROKERS || "localhost:9092").split(","),
  KAFKA_CLIENT_ID: process.env.KAFKA_CLIENT_ID || "user-service",
  KAFKA_GROUP_ID: process.env.KAFKA_GROUP_ID || "user-service-group",
};

module.exports = config;
