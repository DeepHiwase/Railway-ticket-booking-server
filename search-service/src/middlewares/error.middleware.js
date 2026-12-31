const { AppError } = require("../utils/error");
const logger = require("../configs/logger");

/**
 * Global Express error-handling middleware.
 */
const errorHandler = (err, req, res, next) => {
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
