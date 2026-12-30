const { verifyAccessToken } = require("../utils/auth");
const { UnauthorizedError } = require("../utils/error");

/**
 * Verifies the JWT access token from cookie or Authorization header and attaches req.userId.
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
    const payload = verifyAccessToken(accessToken);
    req.userId = payload.id;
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
