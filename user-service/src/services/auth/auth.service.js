const bcrypt = require("bcrypt");
const config = require("../../configs");
const PrismaDB = require("../../configs/prisma");
const { ConflictError, BadRequestError } = require("../../utils/error");
const {
  generateAndStoreOtp,
  verifyOtp: verifyStoredOtp,
} = require("../../utils/otp");
const { sendOtpEmail, verifyOtpEmail } = require("../../utils/email");

const sendOtp = async (firstName, lastName, email, password) => {
  const db = PrismaDB.getInstance();
  const existingUser = await db.orm.public.User.where({ email }).first();

  if (existingUser) {
    throw new ConflictError("User with this email already exists");
  }

  const hashedPassword = await bcrypt.hash(password, config.SALT_ROUNDS);
  const meta = { firstName, lastName, email, hashedPassword };

  const { otp, otpSessionId } = await generateAndStoreOtp(meta);
  await sendOtpEmail(email, otp);

  return { otpSessionId };
};

/**
 * Verifies the OTP, creates the verified user in PostgreSQL, sends confirmation email, and returns the user.
 */
const verifyOtp = async (otp, otpSessionId) => {
  const meta = await verifyStoredOtp(otpSessionId, otp);

  if (!meta) {
    throw new BadRequestError("Invalid or expired OTP");
  }

  const db = PrismaDB.getInstance();
  const user = await db.orm.public.User.create({
    firstName: meta.firstName,
    lastName: meta.lastName,
    email: meta.email,
    password: meta.hashedPassword,
    emailVerified: true,
  });

  await verifyOtpEmail(meta.email, otp);

  const { password: _, ...safeUser } = user;
  return safeUser;
};

module.exports = {
  sendOtp,
  verifyOtp,
};
