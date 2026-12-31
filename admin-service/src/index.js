const express = require("express");

const config = require("./configs");
const logger = require("./configs/logger");
const PrismaDB = require("./configs/prisma");
const RedisClient = require("./configs/redis");
const { adminProducer } = require("./kafka/producer/admin.producer");
const reqLogger = require("./middlewares/req.middleware");
const errorHandler = require("./middlewares/error.middleware");
const requireGateway = require("./middlewares/gateway.middleware");
const routes = require("./routes");

const app = express();
const PORT = config.PORT;

app.use(reqLogger);

// Routes
app.get("/", (req, res) => {
  res.send("Hello from index.js of admin-service");
});

app.get("/health", (req, res) => {
  res.status(200).json({ message: "ok" });
});

app.use("/api/v1", requireGateway, express.json(), routes);

// Error handling middleware (must be registered after routes)
app.use(errorHandler);

const startServer = async () => {
  try {
    if (!/^[a-f0-9]{64}$/.test(config.GATEWAY_INTERNAL_SECRET)) {
      throw new Error("Set GATEWAY_INTERNAL_SECRET to the same private value as api-gateway");
    }
    RedisClient.getInstance();
    await PrismaDB.connect();
    await adminProducer.connect();

    const server = app.listen(PORT, config.HOST, () => {
      logger.info(`admin-service running on port ${PORT}`);
    });
    server.on("error", (error) => {
      logger.error(error);
      process.exit(1);
    });
  } catch (error) {
    logger.error(error);
    process.exit(1);
  }
};

startServer();
