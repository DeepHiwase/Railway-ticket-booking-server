const express = require("express");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");

const config = require("./configs");
const logger = require("./configs/logger");
const RedisClient = require("./configs/redis");
const corsMiddleware = require("./middlewares/cors.middleware");
const reqLogger = require("./middlewares/req.middleware");
const { ipRateLimit } = require("./middlewares/rateLimiting.middleware");
const notFoundHandler = require("./middlewares/notFound.middleware");
const errorHandler = require("./middlewares/error.middleware");
const routes = require("./routes");

const app = express();
const PORT = config.PORT;

// Middleware
app.use(helmet());
app.use(corsMiddleware);
app.use(cookieParser());
app.use(reqLogger);

// Gateway health check
app.get("/", (req, res) => {
  res.send("Hello from index.js of api-gateway");
});

app.get("/health", (req, res) => {
  res.status(200).json({ message: "ok" });
});

// Proxy routes (mounted before express.json so request bodies stream to downstream services)
app.use(ipRateLimit(), routes);

// 404 & Error handling middleware
app.use(notFoundHandler);
app.use(errorHandler);

const startServer = async () => {
  try {
    if (!config.JWT_ACCESS_SECRET || config.JWT_ACCESS_SECRET === "dev_jwt_access_secret") {
      throw new Error("Set JWT_ACCESS_SECRET to the same private value as user-service");
    }
    if (!/^[a-f0-9]{64}$/.test(config.GATEWAY_INTERNAL_SECRET)) {
      throw new Error("Set GATEWAY_INTERNAL_SECRET to 32 random bytes encoded as lowercase hex");
    }
    RedisClient.getInstance();

    const server = app.listen(PORT, () => {
      logger.info(`api-gateway running on port ${PORT}`);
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
