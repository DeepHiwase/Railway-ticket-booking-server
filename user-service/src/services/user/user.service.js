const config = require("../../configs");
const logger = require("../../configs/logger");
const PrismaDB = require("../../configs/prisma");
const RedisClient = require("../../configs/redis");
const { NotFoundError } = require("../../utils/error");

const redis = RedisClient.getInstance();

/**
 * Returns the user profile from Redis cache, falling back to PostgreSQL on cache miss.
 */
const getProfile = async (userId) => {
  const cacheKey = `user:${userId}`;
  const cachedUser = await redis.get(cacheKey);

  if (cachedUser) {
    logger.debug(`Cache hit for ${cacheKey}`);
    return JSON.parse(cachedUser);
  }

  logger.debug(`Cache miss for ${cacheKey}, fetching from PostgreSQL`);

  const db = PrismaDB.getInstance();
  const user = await db.orm.public.User.where({ id: userId }).first();

  if (!user) {
    throw new NotFoundError("User not found");
  }

  const { password: _, ...safeUser } = user;
  await redis.set(
    cacheKey,
    JSON.stringify(safeUser),
    "EX",
    config.REDIS_USER_TTL
  );

  return safeUser;
};

module.exports = {
  getProfile,
};
