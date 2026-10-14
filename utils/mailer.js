const nodemailer = require("nodemailer");

// ── Transporter — created once, reused for all sends ─────────────────────────
// Reads GMAIL_USER, GMAIL_PASSWORD, ADMIN_EMAIL from env.
// Sending is always best-effort: errors are logged but never thrown,
// so a mail failure never breaks the API response to the user.

let _transporter = null;

function getTransporter() {
  if (_transporter) return _transporter;
  _transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.GMAIL_USER,
      pass: process.env.GMAIL_PASSWORD, // use an App Password, not account password
    },
  });
  return _transporter;
}

/**
 * Send an email notification to the admin.
 * Always resolves — never rejects (errors are logged to console only).
 *
 * @param {{ subject: string, html: string, text?: string }} options
 */
const notifyAdmin = async ({ subject, html, text }) => {
  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail || !process.env.GMAIL_USER || !process.env.GMAIL_PASSWORD) {
    console.warn(
      "[mailer] Email env vars not configured — skipping notification.",
    );
    return;
  }
  try {
    const info = await getTransporter().sendMail({
      from: `"Vruksh DataHub" <${process.env.GMAIL_USER}>`,
      to: adminEmail,
      subject,
      text: text || subject,
      html,
    });
    console.log(`[mailer] Notification sent: ${info.messageId}`);
  } catch (err) {
    console.error("[mailer] Failed to send email notification:", err.message);
  }
};

module.exports = { notifyAdmin };
