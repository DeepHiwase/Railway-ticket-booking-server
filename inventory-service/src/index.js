const express = require("express");
const cookieParser = require("cookie-parser");

const config = require("./configs");
const logger = require("./configs/logger");
const PrismaDB = require("./configs/prisma");
const RedisClient = require("./configs/redis");
const inventoryProducer = require("./kafka/producer/inventory.producer");
const inventoryConsumer = require("./kafka/consumer/inventory.consumer");
const reqLogger = require("./middlewares/req.middleware");
const errorHandler = require("./middlewares/error.middleware");
const routes = require("./routes");

const app = express();
const PORT = config.PORT;

// Middleware (CORS, rate limiting, and auth are handled by api-gateway)
app.use(cookieParser());
app.use(express.json());
app.use(reqLogger);

// Routes
app.get("/", (req, res) => {
  res.send("Hello from index.js of inventory-service");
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
    await inventoryProducer.connect();
    await inventoryConsumer.start();

    const server = app.listen(PORT, () => {
      logger.info(`inventory-service running on port ${PORT}`);
    });
  } catch (error) {
    logger.error("Failed to start inventory-service:", error);
    process.exit(1);
  }
};

startServer();
