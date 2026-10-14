const Feedback = require("../models/feedback");
const { notifyAdmin } = require("../../utils/mailer");

const paginate = (page, limit) => ({
  skip: (Number(page) - 1) * Number(limit),
  limit: Number(limit),
});

const STARS = (n) => "★".repeat(n) + "☆".repeat(5 - n);

/**
 * Submit new feedback (from website).
 * Saves to DB first, then fires email notification to admin (best-effort).
 */
const submit = async ({ name, role, review, rating }) => {
  if (!name || !review || !rating) {
    const err = new Error("name, review and rating are required");
    err.status = 400;
    throw err;
  }
  const r = Number(rating);
  if (r < 1 || r > 5) {
    const err = new Error("rating must be between 1 and 5");
    err.status = 400;
    throw err;
  }

  // Save first — notification is fire-and-forget
  const doc = await Feedback.create({ name, role, review, rating: r });

  const ratingColor =
    { 5: "#10b981", 4: "#3b82f6", 3: "#f59e0b", 2: "#f97316", 1: "#ef4444" }[
      r
    ] || "#94a3b8";

  notifyAdmin({
    subject: `New Review (${r}/5 ★) from ${name}`,
    html: `
      <div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;background:#f8fafc;padding:0;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0">
        <div style="background:linear-gradient(135deg,#1e293b,#334155);padding:20px 24px">
          <h2 style="color:#fff;margin:0;font-size:1.05rem;font-weight:600">New Feedback Received</h2>
          <p style="color:rgba(255,255,255,.6);margin:4px 0 0;font-size:0.8rem">Vruksh Special School Website</p>
        </div>
        <div style="padding:24px">

          <!-- Reviewer -->
          <div style="display:flex;align-items:center;gap:14px;margin-bottom:20px">
            <div style="width:48px;height:48px;border-radius:50%;background:linear-gradient(135deg,#6366f1,#8b5cf6);display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;font-size:1.2rem;flex-shrink:0">
              ${name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div style="font-weight:700;color:#1e293b;font-size:1rem">${name}</div>
              ${role ? `<div style="color:#64748b;font-size:0.82rem">${role}</div>` : ""}
            </div>
            <div style="margin-left:auto;text-align:right">
              <div style="font-size:1.4rem;color:${ratingColor};font-weight:700;line-height:1">${r}/5</div>
              <div style="color:#f59e0b;font-size:1rem;letter-spacing:1px">${STARS(r)}</div>
            </div>
          </div>

          <!-- Review -->
          <div style="padding:16px;background:#fff;border:1px solid #e2e8f0;border-radius:10px;position:relative">
            <div style="font-size:2rem;color:#e2e8f0;line-height:1;position:absolute;top:-8px;left:14px">"</div>
            <p style="margin:8px 0 0;color:#334155;font-size:0.9rem;line-height:1.7">${review}</p>
          </div>

          <div style="margin-top:14px;font-size:0.78rem;color:#94a3b8">
            Submitted: ${new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
          </div>
        </div>
        <div style="padding:14px 24px;background:#f1f5f9;border-top:1px solid #e2e8f0;font-size:0.75rem;color:#94a3b8;text-align:center">
          This feedback is saved with status <strong>Active</strong> and will appear on the website.
          Log in to the dashboard to hide or delete it.
        </div>
      </div>
    `,
    text: `New ${r}/5 review from ${name}${role ? ` (${role})` : ""}\n\n"${review}"`,
  });

  return doc;
};

/**
 * Public list — only active feedback, for website display.
 */
const getPublic = async ({
  limit = 20,
  sort = "submittedDate",
  order = "desc",
}) => {
  return Feedback.find({ status: "active" })
    .sort({ [sort]: order === "asc" ? 1 : -1 })
    .limit(Number(limit))
    .select("name role review rating submittedDate")
    .lean();
};

/**
 * Paginated + filtered list for the staff dashboard (all statuses).
 */
const getAll = async ({
  search = "",
  status = "",
  rating = "",
  page = 1,
  limit = 20,
  sort = "submittedDate",
  order = "desc",
}) => {
  const filter = {};
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { role: { $regex: search, $options: "i" } },
      { review: { $regex: search, $options: "i" } },
    ];
  }
  if (status) filter.status = status;
  if (rating) filter.rating = Number(rating);

  const { skip, limit: lim } = paginate(page, limit);
  const [data, total] = await Promise.all([
    Feedback.find(filter)
      .sort({ [sort]: order === "asc" ? 1 : -1 })
      .skip(skip)
      .limit(lim)
      .lean(),
    Feedback.countDocuments(filter),
  ]);
  return { data, total, page: Number(page), limit: lim };
};

/**
 * Toggle a feedback entry's status between active and disabled.
 */
const updateStatus = async (id, status) => {
  if (!["active", "disabled"].includes(status)) {
    const err = new Error("status must be 'active' or 'disabled'");
    err.status = 400;
    throw err;
  }
  const doc = await Feedback.findByIdAndUpdate(id, { status }, { new: true });
  if (!doc) {
    const err = new Error("Feedback not found");
    err.status = 404;
    throw err;
  }
  return doc;
};

/**
 * Delete a feedback entry by id.
 */
const remove = async (id) => {
  await Feedback.findByIdAndDelete(id);
};

module.exports = { submit, getPublic, getAll, updateStatus, remove };
