const winston = require("winston");

const config = require("./index");

const logger = winston.createLogger({
  level: config.LOG_LEVEL,
  defaultMeta: { service: config.SERVICE_NAME },
  format: winston.format.combine(
    winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    winston.format.errors({ stack: true }),
    winston.format.printf(({ timestamp, level, service, message, stack }) => {
      return `[${timestamp}] [${level.toUpperCase()}] [${service}]: ${stack || message}`;
    })
  ),
  transports: [new winston.transports.Console()],
});

module.exports = logger;
