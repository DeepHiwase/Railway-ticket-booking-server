const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const config = require("../configs");

/**
 * Generates a short-lived JWT access token for the given userId.
 */
const generateAccessToken = (userId) => {
  return jwt.sign({ id: userId }, config.JWT_ACCESS_SECRET, {
    expiresIn: config.ACCESS_TOKEN_EXP,
  });
};

/**
 * Generates a long-lived JWT refresh token with a unique jti for rotation tracking.
 */
const generateRefreshToken = (userId) => {
  return jwt.sign(
    { id: userId, jti: crypto.randomUUID() },
    config.JWT_REFRESH_SECRET,
    {
      expiresIn: config.REFRESH_TOKEN_EXP,
    }
  );
};

/**
 * Verifies a JWT access token and returns its decoded payload.
 */
const verifyAccessToken = (accessToken) => {
  return jwt.verify(accessToken, config.JWT_ACCESS_SECRET);
};

/**
 * Verifies a JWT refresh token and returns its decoded payload.
 */
const verifyRefreshToken = (refreshToken) => {
  return jwt.verify(refreshToken, config.JWT_REFRESH_SECRET);
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
};
