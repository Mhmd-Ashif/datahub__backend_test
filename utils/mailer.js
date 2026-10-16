/**
 * Brevo transactional email client.
 *
 * Required environment variables:
 * BREVO_API_KEY
 * BREVO_SENDER_EMAIL
 * ADMIN_EMAIL
 *
 * Optional:
 * BREVO_SENDER_NAME
 *
 * Sending is best-effort: email failures are logged but
 * never thrown, so they do not break the API response.
 */

let senderConfig = null;

function getSenderConfig() {
  if (senderConfig) return senderConfig;

  const apiKey = process.env.BREVO_API_KEY?.trim();
  const senderEmail = "support@webgi.in";
  const senderName = "Web Global Innovations";

  if (!apiKey || !senderEmail) {
    throw new Error(
      "Missing BREVO_API_KEY or BREVO_SENDER_EMAIL environment variable",
    );
  }

  senderConfig = { apiKey, senderEmail, senderName };
  return senderConfig;
}

/**
 * Send an email notification to the admin.
 *
 * @param {{ subject: string, html: string, text?: string }} options
 */
const notifyAdmin = async ({ subject, html, text }) => {
  const adminEmail = process.env.ADMIN_EMAIL?.trim();

  if (!adminEmail) {
    console.warn("[mailer] ADMIN_EMAIL is not configured.");
    return;
  }

  try {
    const { apiKey, senderEmail, senderName } = getSenderConfig();

    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        accept: "application/json",
        "content-type": "application/json",
        "api-key": apiKey,
      },
      body: JSON.stringify({
        sender: {
          name: senderName,
          email: senderEmail,
        },
        to: [{ email: adminEmail }],
        subject,
        htmlContent: html || undefined,
        textContent: text || subject,
      }),
    });

    const responseBody = await response.text();

    if (!response.ok) {
      console.error(
        `[mailer] Brevo API failed (${response.status}):`,
        responseBody,
      );
      return;
    }

    let result = {};
    try {
      result = responseBody ? JSON.parse(responseBody) : {};
    } catch {
      // A successful response may not contain a JSON body.
    }

    console.log(
      `[mailer] Notification sent successfully. Message ID: ${
        result.messageId || "accepted by Brevo"
      }`,
    );
  } catch (err) {
    console.error("[mailer] Failed to send email notification:", err.message);
  }
};

module.exports = { notifyAdmin };
