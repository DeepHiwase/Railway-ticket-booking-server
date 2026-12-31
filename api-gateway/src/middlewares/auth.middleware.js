const jwt = require("jsonwebtoken");
const config = require("../configs");
const { UnauthorizedError } = require("../utils/error");

/**
 * Verifies the JWT access token from cookie or Authorization header,
 * sets req.userId, and forwards x-user-id to downstream services.
 */
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const bearerToken =
    authHeader && authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : null;

  const accessToken = req.cookies?.accessToken || bearerToken;

  if (!accessToken) {
    throw new UnauthorizedError("Access token is missing", "UNAUTHORIZED");
  }

  try {
    const payload = jwt.verify(accessToken, config.JWT_ACCESS_SECRET);
    req.userId = payload.id;
    req.headers["x-user-id"] = payload.id;
    next();
  } catch (error) {
    throw new UnauthorizedError(
      "Invalid or expired access token",
      "UNAUTHORIZED"
    );
  }
};

module.exports = {
  authenticate,
};
