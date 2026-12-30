const express = require("express");

const router = express.Router();

router.get("/notifications/health", (req, res) => {
  res.status(200).json({ message: "notification-service ok" });
});

module.exports = router;
