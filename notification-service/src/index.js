const express = require("express");
const helmet = require("helmet");

const config = require("./configs");
const logger = require("./configs/logger");
const reqLogger = require("./middlewares/req.middleware");
const errorHandler = require("./middlewares/error.middleware");
const routes = require("./routes");
const emailConsumer = require("./kafka/consumer/email.consumer");

const app = express();
const PORT = config.PORT;

// Middleware
app.use(helmet());
app.use(reqLogger);

// Routes
app.get("/", (req, res) => {
  res.send("Hello from index.js of notification-service");
});

app.get("/health", (req, res) => {
  res.status(200).json({ message: "ok" });
});

app.use("/", routes);

// Error handling middleware (must be registered after routes)
app.use(errorHandler);

const startServer = async () => {
  try {
    await emailConsumer.start();
    logger.info("Email consumer started");

    const server = app.listen(PORT, config.HOST, () => {
      logger.info(`notification-service running on port ${PORT}`);
    });
  } catch (error) {
    logger.error(error);
    process.exit(1);
  }
};

startServer();
