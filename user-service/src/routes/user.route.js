const express = require("express");
const { authenticate } = require("../middlewares/auth.middleware");
const { getProfile } = require("../controllers/user.controller");

const router = express.Router();

router.get("/get-profile", authenticate, getProfile);

module.exports = router;
