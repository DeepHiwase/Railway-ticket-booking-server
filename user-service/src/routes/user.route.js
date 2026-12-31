const express = require("express");
const { getProfile } = require("../controllers/user.controller");

const router = express.Router();

router.get("/get-profile", getProfile);

module.exports = router;
