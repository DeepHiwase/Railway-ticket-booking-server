const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const config = require("../../configs");
const logger = require("../../configs/logger");
const PrismaDB = require("../../configs/prisma");
const RedisClient = require("../../configs/redis");
const notificationProducer = require("../../kafka/producer/notification.producer");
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
const { verifyOtpEmail } = require("../../utils/email");
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require("../../utils/auth");

const redis = RedisClient.getInstance();
const googleClient = new OAuth2Client(config.GOOGLE_CLIENT_ID);

const sendOtp = async (firstName, lastName, email, password) => {
  const db = PrismaDB.getInstance();
  const existingUser = await db.orm.public.User.where({ email }).first();

  if (existingUser) {
    throw new ConflictError("User with this email already exists");
  }

  const hashedPassword = await bcrypt.hash(password, config.SALT_ROUNDS);
  const meta = { firstName, lastName, email, hashedPassword };

  const { otp, otpSessionId } = await generateAndStoreOtp(meta);
  await notificationProducer.sendOtpEmail(email, otp, config.OTP_TTL / 60);
  logger.info(`OTP email queued for ${email}`);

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

  const { accessToken, refreshToken } = await issueTokensAndCacheUser(
    user,
    deviceId
  );

  return {
    accessToken,
    refreshToken,
  };
};

const issueTokensAndCacheUser = async (user, deviceId) => {
  const accessToken = generateAccessToken(user.id);
  const refreshToken = generateRefreshToken(user.id);
  const { jti } = jwt.decode(refreshToken);

  await redis.set(
    `refresh:${user.id}:${deviceId}`,
    jti,
    "EX",
    config.REFRESH_TOKEN_EXP_SEC
  );

  const { password: _, ...safeUser } = user;
  await redis.set(
    `user:${user.id}`,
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
 * Authenticates a user by email/password, issues access & refresh tokens,
 * stores the refresh jti (per device) and user cache in Redis.
 */
const login = async (email, password, deviceId) => {
  const db = PrismaDB.getInstance();
  const existingUser = await db.orm.public.User.where({ email }).first();

  if (!existingUser || !existingUser.password) {
    throw new BadRequestError("Invalid email or password");
  }

  const isPasswordMatch = await bcrypt.compare(password, existingUser.password);
  if (!isPasswordMatch) {
    throw new BadRequestError("Invalid email or password");
  }

  return issueTokensAndCacheUser(existingUser, deviceId);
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

/**
 * Verifies a Google ID token using google-auth-library and returns normalized Google user info.
 */
const verifyGoogleIdToken = async (idToken, deviceId) => {
  let ticket;
  try {
    ticket = await googleClient.verifyIdToken({
      idToken,
      audience: config.GOOGLE_CLIENT_ID,
    });
  } catch (error) {
    throw new BadRequestError("Invalid Google ID Token", "INVALID_TOKEN");
  }

  const payload = ticket.getPayload();
  if (!payload || !payload.email) {
    throw new BadRequestError("Invalid Google ID Token", "INVALID_TOKEN");
  }

  const googleUser = {
    provider: payload.iss,
    email: payload.email,
    firstName: payload.given_name || "",
    lastName: payload.family_name || "",
    providerId: payload.sub,
    emailVerified: Boolean(payload.email_verified),
    picture: payload.picture || null,
  };

  const db = PrismaDB.getInstance();

  const user = await db.transaction(async (tx) => {
    const googleAuth = await tx.orm.public.AuthProvider.where({
      provider: googleUser.provider,
      providerId: googleUser.providerId,
    })
      .include("user")
      .first();

    if (googleAuth) {
      return googleAuth.user;
    }

    const existingUser = await tx.orm.public.User.where({
      email: googleUser.email,
    }).first();

    if (existingUser) {
      await tx.orm.public.AuthProvider.create({
        provider: googleUser.provider,
        providerId: googleUser.providerId,
        userId: existingUser.id,
      });
      return existingUser;
    }

    const newUser = await tx.orm.public.User.create({
      firstName: googleUser.firstName,
      lastName: googleUser.lastName,
      email: googleUser.email,
      emailVerified: googleUser.emailVerified,
    });

    await tx.orm.public.AuthProvider.create({
      provider: googleUser.provider,
      providerId: googleUser.providerId,
      userId: newUser.id,
    });

    return newUser;
  });

  const { accessToken, refreshToken } = await issueTokensAndCacheUser(
    user,
    deviceId
  );

  return {
    accessToken,
    refreshToken,
  };
};

module.exports = {
  sendOtp,
  verifyOtp,
  login,
  rotateRefreshToken,
  verifyGoogleIdToken,
};
