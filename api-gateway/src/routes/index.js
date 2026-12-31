const express = require("express");
const config = require("../configs");
const { authenticate, requireAdmin } = require("../middlewares/auth.middleware");
const {
  combineRateLimit,
} = require("../middlewares/rateLimiting.middleware");
const { createServiceProxy } = require("../services/proxy");

const router = express.Router();

const userProxy = createServiceProxy(config.USER_SERVICE_URL, {
  serviceName: "user-service",
  internalSecret: config.GATEWAY_INTERNAL_SECRET,
});
const notificationProxy = createServiceProxy(config.NOTIFICATION_SERVICE_URL, {
  serviceName: "notification-service",
  pathRewrite: (path) => path.replace(/^[^?]*/, "/notifications/health"),
});
const adminProxy = createServiceProxy(config.ADMIN_SERVICE_URL, {
  serviceName: "admin-service",
  internalSecret: config.GATEWAY_INTERNAL_SECRET,
});

// Endpoint-specific combined (IP + route) rate limits for sensitive auth routes
router.post("/api/v1/auth/login", combineRateLimit(5, 15 * 60 * 1000));
router.post("/api/v1/auth/send-otp", combineRateLimit(5, 60 * 60 * 1000));
router.post("/api/v1/auth/verify-otp", combineRateLimit(10, 15 * 60 * 1000));

// Public auth routes -> user-service
router.use("/api/v1/auth", userProxy);

// Protected user routes -> user-service
router.use("/api/v1/users", authenticate, userProxy);

// Protected admin routes -> admin-service
router.use("/api/v1/admin", authenticate, requireAdmin, adminProxy);

router.get(["/notifications/health", "/api/v1/notifications/health"], notificationProxy);

module.exports = router;
