const express = require("express");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");

const config = require("./configs");
const logger = require("./configs/logger");
const PrismaDB = require("./configs/prisma");
const RedisClient = require("./configs/redis");
const corsMiddleware = require("./middlewares/cors.middleware");
const reqLogger = require("./middlewares/req.middleware");
const errorHandler = require("./middlewares/error.middleware");
const routes = require("./routes");
const notificationProducer = require("./kafka/producer/notification.producer");

const app = express();
const PORT = config.PORT;

// Middleware
app.use(helmet());
app.use(corsMiddleware);
app.use(cookieParser());
app.use(express.json());
app.use(reqLogger);

// Routes
app.get("/", (req, res) => {
  res.send("Hello from index.js of user-service");
});

app.get("/health", (req, res) => {
  res.status(200).json({ message: "ok" });
});

app.use("/api/v1", routes);

// Error handling middleware (must be registered after routes)
app.use(errorHandler);

const startServer = async () => {
  try {
    RedisClient.getInstance();
    await PrismaDB.connect();
    await notificationProducer.connect();

    const server = app.listen(PORT, () => {
      logger.info(`user-service running on port ${PORT}`);
    });
  } catch (error) {
    logger.error("Failed to start user-service:", error);
    process.exit(1);
  }
};

startServer();
