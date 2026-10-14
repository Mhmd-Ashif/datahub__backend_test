const Gallery = require("../models/gallery");
const { uploadToS3AsWebp, deleteFromS3 } = require("../../utils/s3");

const HOME_LIMIT_PER_CATEGORY = 8;

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC — home page
// Returns up to 8 items per category that have showInHome: true,
// grouped by category.
// ─────────────────────────────────────────────────────────────────────────────
const getHome = async () => {
  const items = await Gallery.find({ showInHome: true })
    .sort({ category: 1, sortOrder: 1, createdAt: -1 })
    .lean();

  // Group and cap at HOME_LIMIT_PER_CATEGORY per category
  const grouped = {};
  for (const item of items) {
    if (!grouped[item.category]) grouped[item.category] = [];
    if (grouped[item.category].length < HOME_LIMIT_PER_CATEGORY) {
      grouped[item.category].push(item);
    }
  }
  return grouped;
};

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC — gallery page
// Returns all items with showInGallery: true, optionally filtered by category.
// No per-category cap.
// ─────────────────────────────────────────────────────────────────────────────
const getGallery = async ({ category = "" } = {}) => {
  const filter = { showInGallery: true };
  if (category) filter.category = category;

  const items = await Gallery.find(filter)
    .sort({ category: 1, sortOrder: 1, createdAt: -1 })
    .lean();

  // Return grouped by category
  const grouped = {};
  for (const item of items) {
    if (!grouped[item.category]) grouped[item.category] = [];
    grouped[item.category].push(item);
  }
  return grouped;
};

// ─────────────────────────────────────────────────────────────────────────────
// PUBLIC — list all distinct categories (for gallery filter UI)
// ─────────────────────────────────────────────────────────────────────────────
const getCategories = async () => {
  return Gallery.distinct("category");
};

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN — paginated + filtered list of all gallery items
// ─────────────────────────────────────────────────────────────────────────────
const getAll = async ({
  search = "",
  category = "",
  showInHome = "",
  showInGallery = "",
  page = 1,
  limit = 24,
  sort = "createdAt",
  order = "desc",
} = {}) => {
  const filter = {};
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: "i" } },
      { category: { $regex: search, $options: "i" } },
    ];
  }
  if (category) filter.category = category;
  if (showInHome !== "") filter.showInHome = showInHome === "true";
  if (showInGallery !== "") filter.showInGallery = showInGallery === "true";

  const skip = (Number(page) - 1) * Number(limit);
  const [data, total] = await Promise.all([
    Gallery.find(filter)
      .sort({ [sort]: order === "asc" ? 1 : -1 })
      .skip(skip)
      .limit(Number(limit))
      .lean(),
    Gallery.countDocuments(filter),
  ]);
  return { data, total, page: Number(page), limit: Number(limit) };
};

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN — upload one image, optimise to WebP, save to R2, create doc
// file: multer file object (buffer, originalname, mimetype)
// meta: { category, title, showInHome, showInGallery, sortOrder }
// ─────────────────────────────────────────────────────────────────────────────
const upload = async (
  file,
  { category, title, showInHome, showInGallery, sortOrder } = {},
) => {
  if (!file) {
    const err = new Error("Image file is required");
    err.status = 400;
    throw err;
  }
  if (!category || !category.trim()) {
    const err = new Error("category is required");
    err.status = 400;
    throw err;
  }

  // Optimise: resize to max 1600px wide, WebP quality 84
  const url = await uploadToS3AsWebp(file, { maxWidth: 1600, quality: 84 });

  // Extract R2 key from the returned URL for reliable future deletion
  let r2Key = "";
  try {
    r2Key = new URL(url).pathname.replace(/^\//, "");
  } catch {
    r2Key = url.split("/").pop();
  }

  const doc = await Gallery.create({
    url,
    r2Key,
    category: category.trim(),
    title: (title || "").trim(),
    showInHome: showInHome === "true" || showInHome === true,
    showInGallery: showInGallery === "false" ? false : true, // default true
    sortOrder: Number(sortOrder) || 0,
    originalName: file.originalname,
  });

  return doc;
};

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN — update metadata (no image re-upload)
// ─────────────────────────────────────────────────────────────────────────────
const update = async (
  id,
  { category, title, showInHome, showInGallery, sortOrder },
) => {
  const updateFields = {};
  if (category !== undefined) updateFields.category = category.trim();
  if (title !== undefined) updateFields.title = title.trim();
  if (showInHome !== undefined)
    updateFields.showInHome = showInHome === "true" || showInHome === true;
  if (showInGallery !== undefined)
    updateFields.showInGallery = showInGallery === "false" ? false : true;
  if (sortOrder !== undefined) updateFields.sortOrder = Number(sortOrder);

  const doc = await Gallery.findByIdAndUpdate(id, updateFields, { new: true });
  if (!doc) {
    const err = new Error("Gallery item not found");
    err.status = 404;
    throw err;
  }
  return doc;
};

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN — delete image from R2 and remove doc
// ─────────────────────────────────────────────────────────────────────────────
const remove = async (id) => {
  const doc = await Gallery.findById(id);
  if (!doc) {
    const err = new Error("Gallery item not found");
    err.status = 404;
    throw err;
  }

  // Delete from R2 — prefer r2Key, fall back to full URL
  try {
    if (doc.r2Key) {
      const { deleteFromS3 } = require("../../utils/s3");
      // Build a minimal "file URL" the helper can parse — or call S3 directly
      await deleteFromS3(doc.url);
    } else if (doc.url) {
      await deleteFromS3(doc.url);
    }
  } catch (r2Err) {
    // Log but don't block deletion of the DB record
    console.error("R2 delete error (continuing):", r2Err.message);
  }

  await Gallery.findByIdAndDelete(id);
};

// ─────────────────────────────────────────────────────────────────────────────
// ADMIN — bulk delete
// ─────────────────────────────────────────────────────────────────────────────
const bulkRemove = async (ids) => {
  if (!Array.isArray(ids) || ids.length === 0) {
    const err = new Error("ids array is required");
    err.status = 400;
    throw err;
  }
  const docs = await Gallery.find({ _id: { $in: ids } }).lean();
  // Delete from R2 in parallel (best-effort)
  await Promise.allSettled(docs.map((d) => deleteFromS3(d.url)));
  await Gallery.deleteMany({ _id: { $in: ids } });
  return { deleted: docs.length };
};

module.exports = {
  getHome,
  getGallery,
  getCategories,
  getAll,
  upload,
  update,
  remove,
  bulkRemove,
};
