const asyncHandler = require("../utils/asyncHandler");
const { BadRequestError, UnauthorizedError } = require("../utils/error");
const config = require("../configs");
const authService = require("../services/auth/auth.service");
const { getDeviceFingerprint } = require("../utils/deviceFingerprint");

const setAuthCookies = (res, accessToken, refreshToken) => {
  res.cookie("accessToken", accessToken, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    maxAge: config.ACCESS_TOKEN_EXP_SEC * 1000,
  });

  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    maxAge: config.REFRESH_TOKEN_EXP_SEC * 1000,
  });
};

/**
 * Validates registration input, triggers OTP generation/email, and stores otp_session cookie.
 */
const sendOtp = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, password, confirmPassword } = req.body ?? {};

  if (!firstName || !lastName || !email || !password || !confirmPassword) {
    throw new BadRequestError(
      "firstName, lastName, email, password, and confirmPassword are required"
    );
  }

  if (password !== confirmPassword) {
    throw new BadRequestError("Password and confirmPassword do not match");
  }

  const { otpSessionId } = await authService.sendOtp(
    firstName,
    lastName,
    email,
    password
  );

  res.cookie("otp_session", otpSessionId, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    maxAge: config.OTP_TTL * 1000,
  });

  res.status(200).json({
    success: true,
    message: "Otp sent successfully",
  });
});

/**
 * Verifies the OTP using otp_session cookie and creates the user account.
 */
const verifyOtp = asyncHandler(async (req, res) => {
  const { otp } = req.body ?? {};
  const otpSessionId = req.cookies?.otp_session;

  if (!otp) {
    throw new BadRequestError("OTP is required");
  }

  if (!otpSessionId) {
    throw new BadRequestError(
      "OTP session is invalid or has expired. Please request a new OTP."
    );
  }

  const user = await authService.verifyOtp(otp, otpSessionId);
  res.clearCookie("otp_session");

  res.status(201).json({
    success: true,
    message: "User account successfully created",
    data: user,
  });
});

/**
 * Authenticates a user, sets accessToken & refreshToken cookies, and returns user info.
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body ?? {};

  if (!email || !password) {
    throw new BadRequestError("Email and password are required");
  }

  const deviceId = getDeviceFingerprint(req);
  const { accessToken, refreshToken, loggedInUser } = await authService.login(
    email,
    password,
    deviceId
  );

  setAuthCookies(res, accessToken, refreshToken);

  res.status(200).json({
    success: true,
    message: "Login successful",
    data: loggedInUser,
  });
});

/**
 * Rotates the refresh token using the refreshToken cookie and device fingerprint.
 */
const rotateRefreshToken = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies?.refreshToken;

  if (!refreshToken) {
    throw new UnauthorizedError("Refresh token is missing", "LOGIN_AGAIN");
  }

  const deviceId = getDeviceFingerprint(req);
  const { newAccessToken, newRefreshToken } =
    await authService.rotateRefreshToken(refreshToken, deviceId);

  setAuthCookies(res, newAccessToken, newRefreshToken);

  res.status(200).json({
    success: true,
    message: "Access token and refresh token reissued",
  });
});

/**
 * Verifies a Google ID token from the request body and issues accessToken & refreshToken cookies.
 */
const verifyGoogleIdToken = asyncHandler(async (req, res) => {
  const { idToken } = req.body ?? {};

  if (!idToken) {
    throw new BadRequestError("Invalid Google ID Token", "INVALID_TOKEN");
  }

  const deviceId = getDeviceFingerprint(req);
  const { accessToken, refreshToken } =
    await authService.verifyGoogleIdToken(idToken, deviceId);

  setAuthCookies(res, accessToken, refreshToken);

  res.status(200).json({
    success: true,
    message: "Google authentication successful",
  });
});

module.exports = {
  sendOtp,
  verifyOtp,
  login,
  rotateRefreshToken,
  verifyGoogleIdToken,
};
