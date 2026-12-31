const config = require("../configs");
const RedisClient = require("../configs/redis");
const { TooManyRequestsError } = require("../utils/error");

const redis = RedisClient.getInstance();

/**
 * Redis-backed fixed-window rate limiting middleware.
 */
const rateLimiter = (
  maxRequests = config.RATE_LIMIT_MAX_REQUESTS,
  windowSec = config.RATE_LIMIT_WINDOW_SEC
) => {
  return async (req, res, next) => {
    try {
      const identifier = req.userId || req.ip;
      const key = `rate_limit:${identifier}:${req.baseUrl || "global"}`;

      const current = await redis.incr(key);
      if (current === 1) {
        await redis.expire(key, windowSec);
      }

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
      next(error);
    }
  };
};

module.exports = rateLimiter;
