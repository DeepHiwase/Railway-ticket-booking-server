const { AppError } = require("../utils/error");
const logger = require("../configs/logger");

/**
 * Global Express error-handling middleware.
 */
const errorHandler = (err, req, res, next) => {
  if (err.type === "entity.parse.failed" || err.type === "entity.too.large") {
    return res.status(err.statusCode).json({
      success: false,
      error: err.statusCode === 413 ? "PAYLOAD_TOO_LARGE" : "BAD_REQUEST",
      message: err.statusCode === 413 ? "Request body is too large" : "Invalid JSON request body",
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: err.code,
      message: err.message,
    });
  }

  logger.error(err);
  return res.status(500).json({
    success: false,
    error: "INTERNAL_SERVER_ERROR",
    message: "Something went wrong",
  });
};

module.exports = errorHandler;
