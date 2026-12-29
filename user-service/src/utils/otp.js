const crypto = require("crypto");
const otpGenerator = require("otp-generator");

const RedisClient = require("../configs/redis");
const config = require("../configs");
const { TooManyRequestsError } = require("./error");

const redis = RedisClient.getInstance();

/**
 * Computes an HMAC-SHA256 hash of an email + OTP pair.
 */
const hmacFor = (email, otp) => {
  return crypto
    .createHmac("sha256", config.HMAC_SECRET)
    .update(`${email}:${otp}`)
    .digest("hex");
};

/**
 * Enforces per-email hourly OTP rate limits, generates a 6-digit OTP,
 * stores its HMAC hash + metadata in Redis, and returns { otp, otpSessionId }.
 */
const generateAndStoreOtp = async (meta) => {
  const rateKey = `otp:rate:${meta.email}`;
  const sentCount = parseInt((await redis.get(rateKey)) || "0", 10);

  if (sentCount >= config.OTP_RATE_MAX_PER_HOUR) {
    throw new TooManyRequestsError(
      "Too many OTP requests. Please try again later."
    );
  }

  const otp = otpGenerator.generate(6, {
    upperCaseAlphabets: false,
    lowerCaseAlphabets: false,
    specialChars: false,
  });

  const otpSessionId = crypto.randomUUID();
  const hashed = hmacFor(meta.email, otp);

  await redis.set(
    `otp:session:${otpSessionId}`,
    JSON.stringify({
      hashedOtp: hashed,
      meta,
    }),
    "EX",
    config.OTP_TTL
  );

  await redis.incr(rateKey);
  await redis.expire(rateKey, 3600);

  return { otp, otpSessionId };
};

/**
 * Verifies an OTP against the Redis session, enforces max attempts,
 * and returns the stored metadata on success or null on failure/expiry.
 */
const verifyOtp = async (otpSessionId, otp) => {
  const sessionKey = `otp:session:${otpSessionId}`;
  const rawData = await redis.get(sessionKey);

  if (!rawData) {
    return null;
  }

  const { hashedOtp: storedOtp, meta } = JSON.parse(rawData);
  const attemptsKey = `otp:attempts:${meta.email}`;
  const attemptCount = parseInt((await redis.get(attemptsKey)) || "0", 10);

  if (attemptCount >= config.OTP_MAX_VERIFY_ATTEMPTS) {
    throw new TooManyRequestsError(
      "Too many failed OTP verification attempts. Please try again later."
    );
  }

  const hashedOtp = hmacFor(meta.email, otp);
  const hashedBuf = Buffer.from(hashedOtp, "hex");
  const storedBuf = Buffer.from(storedOtp, "hex");

  if (
    hashedBuf.length === storedBuf.length &&
    crypto.timingSafeEqual(hashedBuf, storedBuf)
  ) {
    const rateKey = `otp:rate:${meta.email}`;
    await redis.del(sessionKey, attemptsKey, rateKey);
    return meta;
  }

  await redis.incr(attemptsKey);
  await redis.expire(attemptsKey, config.OTP_TTL);
  return null;
};

module.exports = {
  generateAndStoreOtp,
  verifyOtp,
  hmacFor,
};
