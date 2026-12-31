const { timingSafeEqual } = require("node:crypto");
const config = require("../configs");
const { UnauthorizedError } = require("../utils/error");

const requireGateway = (req, res, next) => {
  const credential = req.get("x-gateway-secret");
  if (!/^[a-f0-9]{64}$/.test(config.GATEWAY_INTERNAL_SECRET) ||
      typeof credential !== "string" || !/^[a-f0-9]{64}$/.test(credential) ||
      !timingSafeEqual(Buffer.from(credential), Buffer.from(config.GATEWAY_INTERNAL_SECRET))) {
    throw new UnauthorizedError("Request must come through the API gateway", "UNAUTHORIZED");
  }

  req.userId = req.get("x-user-id");
  next();
};

module.exports = requireGateway;
