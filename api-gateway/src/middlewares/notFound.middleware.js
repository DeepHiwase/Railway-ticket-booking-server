const { NotFoundError } = require("../utils/error");

/**
 * Handles unmatched routes by forwarding a NotFoundError to the global error handler.
 */
const notFoundHandler = (req, res, next) => {
  next(new NotFoundError(`Route ${req.originalUrl} ${req.method} ${req.path} not found`));
};

module.exports = notFoundHandler;
