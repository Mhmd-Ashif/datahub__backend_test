const ContactForm = require("../models/contactForm");
const { notifyAdmin } = require("../../utils/mailer");

const paginate = (page, limit) => ({
  skip: (Number(page) - 1) * Number(limit),
  limit: Number(limit),
});

/**
 * Submit a new contact form entry (from website).
 * Saves to DB first, then fires email notification to admin (best-effort).
 */
const submit = async ({
  firstName,
  lastName,
  email,
  contactNumber,
  subject,
  message,
  source,
}) => {
  if (!firstName || !lastName || !email || !subject || !message) {
    const err = new Error(
      "firstName, lastName, email, subject and message are required",
    );
    err.status = 400;
    throw err;
  }

  // Save to DB first — this must succeed before we attempt anything else
  const doc = await ContactForm.create({
    firstName,
    lastName,
    email,
    contactNumber,
    subject,
    message,
    source,
  });

  // Fire-and-forget email notification — never blocks the response
  notifyAdmin({
    subject: `New Contact Form — ${subject}`,
    html: `
      <div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;background:#f8fafc;padding:0;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0">
        <div style="background:linear-gradient(135deg,#1e293b,#334155);padding:20px 24px">
          <h2 style="color:#fff;margin:0;font-size:1.05rem;font-weight:600">New Contact Form Submission</h2>
          <p style="color:rgba(255,255,255,.6);margin:4px 0 0;font-size:0.8rem">Vruksh Special School Website</p>
        </div>
        <div style="padding:24px">
          <table style="width:100%;border-collapse:collapse;font-size:0.88rem">
            <tr>
              <td style="padding:8px 0;color:#64748b;width:130px;vertical-align:top;font-weight:600">Name</td>
              <td style="padding:8px 0;color:#1e293b;font-weight:500">${firstName} ${lastName}</td>
            </tr>
            <tr>
              <td style="padding:8px 0;color:#64748b;vertical-align:top;font-weight:600">Email</td>
              <td style="padding:8px 0"><a href="mailto:${email}" style="color:#3b82f6">${email}</a></td>
            </tr>
            ${
              contactNumber
                ? `
            <tr>
              <td style="padding:8px 0;color:#64748b;vertical-align:top;font-weight:600">Phone</td>
              <td style="padding:8px 0;color:#1e293b">${contactNumber}</td>
            </tr>`
                : ""
            }
            <tr>
              <td style="padding:8px 0;color:#64748b;vertical-align:top;font-weight:600">Subject</td>
              <td style="padding:8px 0;color:#1e293b;font-weight:600">${subject}</td>
            </tr>
            <tr>
              <td style="padding:8px 0;color:#64748b;vertical-align:top;font-weight:600">Source</td>
              <td style="padding:8px 0;color:#1e293b">${source || "website"}</td>
            </tr>
            <tr>
              <td style="padding:8px 0;color:#64748b;vertical-align:top;font-weight:600">Received</td>
              <td style="padding:8px 0;color:#1e293b">${new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</td>
            </tr>
          </table>

          <div style="margin-top:16px;padding:14px 16px;background:#fff;border:1px solid #e2e8f0;border-radius:8px">
            <div style="font-size:0.76rem;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#94a3b8;margin-bottom:8px">Message</div>
            <p style="margin:0;color:#334155;font-size:0.88rem;line-height:1.7;white-space:pre-wrap">${message}</p>
          </div>
        </div>
        <div style="padding:14px 24px;background:#f1f5f9;border-top:1px solid #e2e8f0;font-size:0.75rem;color:#94a3b8;text-align:center">
          This is an automated notification from Vruksh DataHub. Log in to mark it as read or reply.
        </div>
      </div>
    `,
    text: `New contact form from ${firstName} ${lastName} (${email})\n\nSubject: ${subject}\n\n${message}`,
  });

  return doc;
};

/**
 * Paginated + filtered list for the staff dashboard.
 */
const getAll = async ({
  search = "",
  isRead = "",
  page = 1,
  limit = 20,
  sort = "submittedDate",
  order = "desc",
}) => {
  const filter = {};
  if (search) {
    filter.$or = [
      { firstName: { $regex: search, $options: "i" } },
      { lastName: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
      { subject: { $regex: search, $options: "i" } },
    ];
  }
  if (isRead !== "") filter.isRead = isRead === "true";

  const { skip, limit: lim } = paginate(page, limit);
  const [data, total] = await Promise.all([
    ContactForm.find(filter)
      .sort({ [sort]: order === "asc" ? 1 : -1 })
      .skip(skip)
      .limit(lim)
      .lean(),
    ContactForm.countDocuments(filter),
  ]);
  return { data, total, page: Number(page), limit: lim };
};

/**
 * Mark a submission as read or unread.
 */
const markRead = async (id, isRead) => {
  const doc = await ContactForm.findByIdAndUpdate(
    id,
    { isRead: isRead !== false },
    { new: true },
  );
  if (!doc) {
    const err = new Error("Contact form submission not found");
    err.status = 404;
    throw err;
  }
  return doc;
};

/**
 * Delete a submission by id.
 */
const remove = async (id) => {
  await ContactForm.findByIdAndDelete(id);
};

module.exports = { submit, getAll, markRead, remove };
