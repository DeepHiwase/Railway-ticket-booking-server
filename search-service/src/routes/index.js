const express = require("express");
const searchRoutes = require("./search.route");

const router = express.Router();

router.get("/search/health", (req, res) => {
  res.status(200).json({ message: "search-service ok" });
});

router.use("/search", searchRoutes);

module.exports = router;
