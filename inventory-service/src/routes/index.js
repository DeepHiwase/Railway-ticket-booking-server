const express = require("express");
const inventoryRoutes = require("./inventory.route");

const router = express.Router();

router.get("/inventory/health", (req, res) => {
  res.status(200).json({ message: "inventory-service ok" });
});

router.use("/inventory", inventoryRoutes);

module.exports = router;
