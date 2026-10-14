const Newsletter = require("../models/newsLetter");

const paginate = (page, limit) => ({
  skip: (Number(page) - 1) * Number(limit),
  limit: Number(limit),
});

/**
 * Subscribe an email (upsert — re-activates if previously disabled).
 */
const subscribe = async ({ email }) => {
  if (!email) {
    const err = new Error("Email is required");
    err.status = 400;
    throw err;
  }
  return Newsletter.findOneAndUpdate(
    { email: email.trim().toLowerCase() },
    { status: "active", submittedDate: new Date() },
    { new: true, upsert: true },
  );
};

/**
 * Paginated + filtered list for the staff dashboard.
 */
const getAll = async ({
  search = "",
  status = "",
  page = 1,
  limit = 20,
  sort = "submittedDate",
  order = "desc",
}) => {
  const filter = {};
  if (search) filter.email = { $regex: search, $options: "i" };
  if (status) filter.status = status;

  const { skip, limit: lim } = paginate(page, limit);
  const [data, total] = await Promise.all([
    Newsletter.find(filter)
      .sort({ [sort]: order === "asc" ? 1 : -1 })
      .skip(skip)
      .limit(lim)
      .lean(),
    Newsletter.countDocuments(filter),
  ]);
  return { data, total, page: Number(page), limit: lim };
};

/**
 * Toggle a subscriber's status between active and disabled.
 */
const updateStatus = async (id, status) => {
  if (!["active", "disabled"].includes(status)) {
    const err = new Error("status must be 'active' or 'disabled'");
    err.status = 400;
    throw err;
  }
  const doc = await Newsletter.findByIdAndUpdate(id, { status }, { new: true });
  if (!doc) {
    const err = new Error("Subscriber not found");
    err.status = 404;
    throw err;
  }
  return doc;
};

/**
 * Delete a subscriber by id.
 */
const remove = async (id) => {
  await Newsletter.findByIdAndDelete(id);
};

module.exports = { subscribe, getAll, updateStatus, remove };
