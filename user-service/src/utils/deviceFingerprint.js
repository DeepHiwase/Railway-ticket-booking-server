const crypto = require("crypto");

/**
 * Computes a SHA-256 fingerprint for the client device from request headers and IP.
 */
const getDeviceFingerprint = (req) => {
  const userAgent = req.headers["user-agent"] || "";
  const ip = req.ip || "";
  const accept = req.headers["accept"] || "";
  const raw = `${userAgent}|${ip}|${accept}`;

  return crypto.createHash("sha256").update(raw).digest("hex");
};

module.exports = {
  getDeviceFingerprint,
};
