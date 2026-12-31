const config = require("../configs");
const RedisClient = require("../configs/redis");
const logger = require("../configs/logger");
const { ServiceUnavailableError, TooManyRequestsError } = require("../utils/error");

const redis = RedisClient.getInstance();
const incrementWithExpiry = `
  local count = redis.call("INCR", KEYS[1])
  if redis.call("PTTL", KEYS[1]) < 0 then
    redis.call("PEXPIRE", KEYS[1], ARGV[1])
  end
  return count
`;

/**
 * Shared Redis-backed fixed-window rate limiter factory (millisecond window precision).
 */
const createRateLimiter = ({ maxRequests, windowMs, keyGenerator }) => {
  return async (req, res, next) => {
    try {
      const key = keyGenerator(req);
      const current = await redis.eval(incrementWithExpiry, 1, key, windowMs);

      const remaining = Math.max(0, maxRequests - current);
      res.setHeader("X-RateLimit-Limit", maxRequests);
      res.setHeader("X-RateLimit-Remaining", remaining);

      if (current > maxRequests) {
        return next(
          new TooManyRequestsError(
            "Too many requests. Please try again later."
          )
        );
      }

      next();
    } catch (error) {
      logger.error(error);
      next(new ServiceUnavailableError("Rate limiter is temporarily unavailable"));
    }
  };
};

/**
 * Rate limits requests per client IP across the gateway.
 */
const ipRateLimit = (
  maxRequests = config.RATE_LIMIT_MAX_REQUESTS,
  windowMs = config.RATE_LIMIT_WINDOW_SEC * 1000
) => {
  return createRateLimiter({
    maxRequests,
    windowMs,
    keyGenerator: (req) => `rate_limit:ip:${req.ip}`,
  });
};

/**
 * Rate limits total requests hitting a specific endpoint (method + path).
 */
const endpointRateLimit = (
  maxRequests = config.RATE_LIMIT_MAX_REQUESTS,
  windowMs = config.RATE_LIMIT_WINDOW_SEC * 1000
) => {
  return createRateLimiter({
    maxRequests,
    windowMs,
    keyGenerator: (req) =>
      `rate_limit:endpoint:${req.method}:${req.baseUrl}${req.path}`,
  });
};

/**
 * Rate limits requests per client IP on a specific endpoint (IP + method + path).
 */
const combineRateLimit = (
  maxRequests = config.RATE_LIMIT_MAX_REQUESTS,
  windowMs = config.RATE_LIMIT_WINDOW_SEC * 1000
) => {
  return createRateLimiter({
    maxRequests,
    windowMs,
    keyGenerator: (req) =>
      `rate_limit:combined:${req.ip}:${req.method}:${req.baseUrl}${req.route?.path ?? req.path}`,
  });
};

module.exports = {
  createRateLimiter,
  ipRateLimit,
  endpointRateLimit,
  combineRateLimit,
};
