const express = require("express");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");

const config = require("./configs");
const logger = require("./configs/logger");
const PrismaDB = require("./configs/prisma");
const RedisClient = require("./configs/redis");
const requireGateway = require("./middlewares/gateway.middleware");
const reqLogger = require("./middlewares/req.middleware");
const errorHandler = require("./middlewares/error.middleware");
const routes = require("./routes");
const notificationProducer = require("./kafka/producer/notification.producer");

const app = express();
const PORT = config.PORT;

// Middleware
app.use(helmet());
app.use(reqLogger);

// Routes
app.get("/", (req, res) => {
  res.send("Hello from index.js of user-service");
});

app.get("/health", (req, res) => {
  res.status(200).json({ message: "ok" });
});

app.use("/api/v1", requireGateway, cookieParser(), express.json(), routes);

// Error handling middleware (must be registered after routes)
app.use(errorHandler);

const startServer = async () => {
  try {
    if (!/^[a-f0-9]{64}$/.test(config.GATEWAY_INTERNAL_SECRET)) {
      throw new Error("Set GATEWAY_INTERNAL_SECRET to the same private value as api-gateway");
    }
    if (!config.JWT_ACCESS_SECRET || config.JWT_ACCESS_SECRET === "dev_jwt_access_secret" ||
        config.JWT_ACCESS_SECRET === config.JWT_REFRESH_SECRET) {
      throw new Error("Set JWT_ACCESS_SECRET to a private value distinct from JWT_REFRESH_SECRET");
    }
    RedisClient.getInstance();
    await PrismaDB.connect();
    await notificationProducer.connect();

    const server = app.listen(PORT, config.HOST, () => {
      logger.info(`user-service running on port ${PORT}`);
    });
  } catch (error) {
    logger.error(error);
    process.exit(1);
  }
};

startServer();
