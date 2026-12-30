const express = require("express");

const { sendOtp, verifyOtp, login } = require("../controllers/auth.controller");

const router = express.Router();

router.post("/send-otp", sendOtp);
router.post("/verify-otp", verifyOtp);
router.post("/login", login);

module.exports = router;
