const express = require("express");
const config = require("../configs");
const { authenticate } = require("../middlewares/auth.middleware");
const { createServiceProxy } = require("../services/proxy");

const router = express.Router();

// Public auth routes -> user-service
router.use(
  "/api/v1/auth",
  createServiceProxy(config.USER_SERVICE_URL, {
    "^/": "/api/v1/auth/",
  })
);

// Protected user routes -> user-service
router.use(
  "/api/v1/users",
  authenticate,
  createServiceProxy(config.USER_SERVICE_URL, {
    "^/": "/api/v1/users/",
  })
);

module.exports = router;
