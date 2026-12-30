const sgMail = require("@sendgrid/mail");
const config = require("../configs");
const logger = require("../configs/logger");

if (config.SENDGRID_API_KEY) {
  sgMail.setApiKey(config.SENDGRID_API_KEY);
}

/**
 * Sends an email via SendGrid.
 */
const sendEmail = async ({ to, subject, html, text }) => {
  const msg = {
    to,
    from: config.SENDGRID_FROM_EMAIL,
    subject,
    text,
    html,
  };

  try {
    await sgMail.send(msg);
    logger.info(`Email sent to ${to} (${subject})`);
  } catch (error) {
    logger.error(`Failed to send email to ${to}:`, error);
    throw error;
  }
};

/**
 * Sends a one-time password (OTP) email.
 */
const sendOtpEmail = async (to, otp) => {
  const subject = "Your IRCTC One-Time Password (OTP)";
  const text = `Your OTP is ${otp}. It is valid for 10 minutes. Do not share it with anyone.`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 8px;">
      <h2 style="color: #1d4ed8; margin-top: 0;">IRCTC Train Ticket Booking</h2>
      <p style="color: #374151; font-size: 15px;">Use the following One-Time Password (OTP) to complete your request:</p>
      <div style="background: #f3f4f6; padding: 16px; text-align: center; border-radius: 6px; margin: 20px 0;">
        <span style="font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #111827;">${otp}</span>
      </div>
      <p style="color: #6b7280; font-size: 13px;">This OTP is valid for <strong>10 minutes</strong>. If you did not request this, please ignore this email.</p>
    </div>
  `;

  await sendEmail({ to, subject, html, text });
};

/**
 * Sends an email verification confirmation / OTP email.
 */
const verifyOtpEmail = async (to, otp) => {
  const subject = "Verify Your Email - IRCTC";
  const text = `Your email verification code is ${otp}. It is valid for 10 minutes.`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 8px;">
      <h2 style="color: #1d4ed8; margin-top: 0;">Verify Your Email Address</h2>
      <p style="color: #374151; font-size: 15px;">Welcome to IRCTC! Enter this verification code to verify your email address:</p>
      <div style="background: #f3f4f6; padding: 16px; text-align: center; border-radius: 6px; margin: 20px 0;">
        <span style="font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #111827;">${otp}</span>
      </div>
      <p style="color: #6b7280; font-size: 13px;">This verification code expires in <strong>10 minutes</strong>. Never share your OTP with anyone.</p>
    </div>
  `;

  await sendEmail({ to, subject, html, text });
};

/**
 * Sends a welcome email after successful account creation.
 */
const sendWelcomeEmail = async (to, firstName = "Traveler") => {
  const subject = "Welcome to IRCTC Train Ticket Booking!";
  const text = `Welcome ${firstName}! Your IRCTC account has been created and verified successfully.`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 8px;">
      <h2 style="color: #1d4ed8; margin-top: 0;">Welcome to IRCTC, ${firstName}!</h2>
      <p style="color: #374151; font-size: 15px;">Your account has been verified and created successfully. You can now log in and start booking train tickets.</p>
      <p style="color: #6b7280; font-size: 13px;">Happy journey!</p>
    </div>
  `;

  await sendEmail({ to, subject, html, text });
};

module.exports = {
  sendEmail,
  sendOtpEmail,
  verifyOtpEmail,
  sendWelcomeEmail,
};
