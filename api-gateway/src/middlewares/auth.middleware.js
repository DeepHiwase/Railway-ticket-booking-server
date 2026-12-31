const jwt = require("jsonwebtoken");
const config = require("../configs");
const { ForbiddenError, UnauthorizedError } = require("../utils/error");

/**
 * Verifies the JWT access token from cookie or Authorization header,
 * and attaches the authenticated user ID for the proxy.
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

  let payload;
  try {
    payload = jwt.verify(accessToken, config.JWT_ACCESS_SECRET, {
      algorithms: ["HS256"],
    });
  } catch (error) {
    throw new UnauthorizedError(
      "Invalid or expired access token",
      "UNAUTHORIZED"
    );
  }

  if (typeof payload?.id !== "string" || !/^[a-zA-Z0-9_-]+$/.test(payload.id) ||
      !Number.isFinite(payload.exp) || payload.jti !== undefined) {
    throw new UnauthorizedError("Invalid access token", "UNAUTHORIZED");
  }

  req.userId = payload.id;
  next();
};

const requireAdmin = (req, res, next) => {
  if (!config.ADMIN_USER_IDS.has(req.userId)) {
    throw new ForbiddenError("Administrator access is required");
  }
  next();
};

module.exports = { authenticate, requireAdmin };
