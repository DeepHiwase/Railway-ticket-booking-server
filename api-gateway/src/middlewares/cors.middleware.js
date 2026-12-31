const cors = require("cors");
const config = require("../configs");

const corsMiddleware = cors({
  origin: config.ALLOWED_ORIGINS.split(",").map((origin) => origin.trim()),
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"],
  allowedHeaders: [
    "Origin",
    "X-Requested-With",
    "Content-Type",
    "Accept",
    "Authorization",
  ],
});

module.exports = corsMiddleware;
