const nodemailer = require('nodemailer');
const { smtp, clientUrl } = require('../../config/env');
const logger = require('../../config/logger');

const transporter = nodemailer.createTransport({
  host: smtp.host,
  port: smtp.port,
  secure: smtp.port === 465,
  auth: { user: smtp.user, pass: smtp.password },
});

const baseTemplate = (title, bodyHtml) => `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #fff;">
    <div style="background: #0F766E; padding: 24px; text-align: center;">
      <h1 style="color: #fff; margin: 0; font-size: 22px;">MediConnect AI</h1>
    </div>
    <div style="padding: 32px 24px; color: #1F2937;">
      <h2 style="font-size: 18px; margin-top: 0;">${title}</h2>
      ${bodyHtml}
    </div>
    <div style="padding: 16px 24px; background: #F9FAFB; color: #9CA3AF; font-size: 12px; text-align: center;">
      © ${new Date().getFullYear()} MediConnect AI. This is an automated message — please do not reply directly.
    </div>
  </div>
`;

const sendEmail = async ({ to, subject, html }) => {
  try {
    await transporter.sendMail({
      from: `"MediConnect AI" <${smtp.from}>`,
      to,
      subject,
      html,
    });
  } catch (err) {
    logger.error(`Failed to send email to ${to}: ${err.message}`);
    throw err;
  }
};

exports.sendWelcomeEmail = (user) =>
  sendEmail({
    to: user.email,
    subject: 'Welcome to MediConnect AI',
    html: baseTemplate(
      `Welcome, ${user.name}!`,
      `<p>Your account has been created successfully. You can now log in and start using MediConnect AI.</p>`
    ),
  });

exports.sendPasswordResetEmail = (user, resetToken) => {
  const resetUrl = `${clientUrl}/reset-password?token=${resetToken}`;
  return sendEmail({
    to: user.email,
    subject: 'Reset Your Password',
    html: baseTemplate(
      'Password Reset Request',
      `<p>We received a request to reset your password. This link expires in 15 minutes.</p>
       <p><a href="${resetUrl}" style="background:#0F766E;color:#fff;padding:10px 20px;text-decoration:none;border-radius:6px;">Reset Password</a></p>
       <p style="font-size:13px;color:#6B7280;">If you didn't request this, you can safely ignore this email.</p>`
    ),
  });
};

exports.sendDoctorVerifiedEmail = (doctor) =>
  sendEmail({
    to: doctor.email,
    subject: 'Your Doctor Account Has Been Verified',
    html: baseTemplate(
      'Verification Approved ✅',
      `<p>Congratulations, Dr. ${doctor.name}! Your credentials have been verified. You are now visible to patients and can accept appointments.</p>`
    ),
  });

exports.sendDoctorRejectedEmail = (doctor, reason) =>
  sendEmail({
    to: doctor.email,
    subject: 'Update on Your Doctor Account Application',
    html: baseTemplate(
      'Verification Update',
      `<p>We were unable to verify your account at this time.</p>
       ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ''}
       <p>Please contact support if you believe this is an error.</p>`
    ),
  });

exports.sendGenericNotificationEmail = (user, title, message) =>
  sendEmail({
    to: user.email,
    subject: title,
    html: baseTemplate(title, `<p>${message}</p>`),
  });