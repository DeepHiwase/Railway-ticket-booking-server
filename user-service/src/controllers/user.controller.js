const asyncHandler = require("../utils/asyncHandler");
const userService = require("../services/user/user.service");

/**
 * Returns the authenticated user's profile.
 */
const getProfile = asyncHandler(async (req, res) => {
  const user = await userService.getProfile(req.userId);

  res.status(200).json({
    success: true,
    data: user,
  });
});

module.exports = {
  getProfile,
};
