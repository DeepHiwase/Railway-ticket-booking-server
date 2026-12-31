const express = require("express");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");

const config = require("./configs");
const logger = require("./configs/logger");
const RedisClient = require("./configs/redis");
const corsMiddleware = require("./middlewares/cors.middleware");
const reqLogger = require("./middlewares/req.middleware");
const rateLimiter = require("./middlewares/rateLimiting.middleware");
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
app.use(rateLimiter());

// Gateway health check
app.get("/", (req, res) => {
  res.send("Hello from index.js of api-gateway");
});

app.get("/health", (req, res) => {
  res.status(200).json({ message: "ok" });
});

// Proxy routes (mounted before express.json so request bodies stream to downstream services)
app.use("/", routes);

app.use(express.json());

// 404 & Error handling middleware
app.use(notFoundHandler);
app.use(errorHandler);

const startServer = async () => {
  try {
    RedisClient.getInstance();

    const server = app.listen(PORT, () => {
      logger.info(`api-gateway running on port ${PORT}`);
    });
  } catch (error) {
    logger.error("Failed to start api-gateway:", error);
    process.exit(1);
  }
};

startServer();
