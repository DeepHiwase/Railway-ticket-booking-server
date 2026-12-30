const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const config = require("../../configs");
const PrismaDB = require("../../configs/prisma");
const RedisClient = require("../../configs/redis");
const {
  ConflictError,
  BadRequestError,
  UnauthorizedError,
  ForbiddenError,
} = require("../../utils/error");
const {
  generateAndStoreOtp,
  verifyOtp: verifyStoredOtp,
} = require("../../utils/otp");
const { sendOtpEmail, verifyOtpEmail } = require("../../utils/email");
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require("../../utils/auth");

const redis = RedisClient.getInstance();

const sendOtp = async (firstName, lastName, email, password) => {
  const db = PrismaDB.getInstance();
  const existingUser = await db.orm.public.User.where({ email }).first();

  if (existingUser) {
    throw new ConflictError("User with this email already exists");
  }

  const hashedPassword = await bcrypt.hash(password, config.SALT_ROUNDS);
  const meta = { firstName, lastName, email, hashedPassword };

  const { otp, otpSessionId } = await generateAndStoreOtp(meta);
  await sendOtpEmail(email, otp);

  return { otpSessionId };
};

/**
 * Verifies the OTP, creates the verified user in PostgreSQL, sends confirmation email, and returns the user.
 */
const verifyOtp = async (otp, otpSessionId) => {
  const meta = await verifyStoredOtp(otpSessionId, otp);

  if (!meta) {
    throw new BadRequestError("Invalid or expired OTP");
  }

  const db = PrismaDB.getInstance();
  const user = await db.orm.public.User.create({
    firstName: meta.firstName,
    lastName: meta.lastName,
    email: meta.email,
    password: meta.hashedPassword,
    emailVerified: true,
  });

  await verifyOtpEmail(meta.email, otp);

  const { password: _, ...safeUser } = user;
  return safeUser;
};

/**
 * Authenticates a user by email/password, issues access & refresh tokens,
 * stores the refresh jti (per device) and user cache in Redis.
 */
const login = async (email, password, deviceId) => {
  const db = PrismaDB.getInstance();
  const existingUser = await db.orm.public.User.where({ email }).first();

  if (!existingUser) {
    throw new BadRequestError("Invalid email or password");
  }

  const isPasswordMatch = await bcrypt.compare(password, existingUser.password);
  if (!isPasswordMatch) {
    throw new BadRequestError("Invalid email or password");
  }

  const accessToken = generateAccessToken(existingUser.id);
  const refreshToken = generateRefreshToken(existingUser.id);
  const { jti } = jwt.decode(refreshToken);

  await redis.set(
    `refresh:${existingUser.id}:${deviceId}`,
    jti,
    "EX",
    config.REFRESH_TOKEN_EXP_SEC
  );

  const { password: _, ...safeUser } = existingUser;
  await redis.set(
    `user:${existingUser.id}`,
    JSON.stringify(safeUser),
    "EX",
    config.REDIS_USER_TTL
  );

  return {
    accessToken,
    refreshToken,
    loggedInUser: safeUser,
  };
};

/**
 * Verifies a refresh token, detects token reuse per device, rotates the jti in Redis,
 * and returns a new access & refresh token pair.
 */
const rotateRefreshToken = async (refreshToken, deviceId) => {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch (error) {
    throw new UnauthorizedError(
      "Invalid or expired refresh token",
      "LOGIN_AGAIN"
    );
  }

  const { id: userId, jti } = payload;
  const refreshKey = `refresh:${userId}:${deviceId}`;
  const storedJti = await redis.get(refreshKey);

  if (!storedJti) {
    throw new ForbiddenError("Session expired", "LOGIN_AGAIN");
  }

  if (jti !== storedJti) {
    await redis.del(refreshKey);
    throw new ForbiddenError("Refresh token reused", "LOGIN_AGAIN");
  }

  const newAccessToken = generateAccessToken(userId);
  const newRefreshToken = generateRefreshToken(userId);
  const { jti: newJti } = jwt.decode(newRefreshToken);

  await redis.set(refreshKey, newJti, "EX", config.REFRESH_TOKEN_EXP_SEC);

  return {
    newAccessToken,
    newRefreshToken,
  };
};

module.exports = {
  sendOtp,
  verifyOtp,
  login,
  rotateRefreshToken,
};
