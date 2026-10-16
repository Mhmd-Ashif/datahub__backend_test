const AWS = require("aws-sdk");
const { v4: uuidv4 } = require("uuid");
const path = require("path");
const sharp = require("sharp");

// ── Cloudflare R2 client ──────────────────────────────────────────────────────
// Key points for R2 compatibility with aws-sdk v2:
// 1. signatureVersion must be "v4"
// 2. region must be "auto" BUT passed via the endpoint hostname — NOT as a
//    separate region param (aws-sdk v2 ignores "auto" and defaults to us-east-1
//    which breaks the signature). Solution: omit region entirely.
// 3. s3ForcePathStyle: true — required for custom endpoints
// 4. endpoint: full R2 endpoint URL (https://<account>.r2.cloudflarestorage.com)

const s3 = new AWS.S3({
  endpoint: process.env.R2_ENDPOINT, // https://<accountId>.r2.cloudflarestorage.com
  accessKeyId: process.env.R2_ACCESS_KEY_ID,
  secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  signatureVersion: "v4",
  s3ForcePathStyle: true, // required for R2 / non-AWS S3-compatible stores
  // Do NOT pass region — aws-sdk v2 will derive it from the endpoint hostname
});

/**
 * Upload raw file buffer to R2 (original format, no conversion).
 */
const uploadToS3 = async (file) => {
  const fileExtension = path.extname(file.originalname);
  const key = `${uuidv4()}${fileExtension}`;
  await s3
    .upload({
      Bucket: process.env.R2_BUCKET_NAME,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
    })
    .promise();
  return `${process.env.R2_PUBLIC_URL}/${key}`;
};

/**
 * Convert image to WebP via sharp, then upload to R2.
 * Resizes to maxWidth preserving aspect ratio. quality 82 keeps size low.
 * Returns public R2 URL.
 */
const uploadToS3AsWebp = async (
  file,
  { maxWidth = 1200, quality = 82 } = {},
) => {
  const webpBuffer = await sharp(file.buffer)
    .resize({ width: maxWidth, withoutEnlargement: true })
    .webp({ quality })
    .toBuffer();
  const key = `${uuidv4()}.webp`;
  await s3
    .upload({
      Bucket: process.env.R2_BUCKET_NAME,
      Key: key,
      Body: webpBuffer,
      ContentType: "image/webp",
    })
    .promise();
  return `${process.env.R2_PUBLIC_URL}/${key}`;
};

/**
 * Delete a file from R2 by its full public URL.
 * Safely handles query strings / fragments via URL parser.
 */
const deleteFromS3 = async (fileUrl) => {
  if (!fileUrl) return;
  let key;
  try {
    const parsed = new URL(fileUrl);
    key = parsed.pathname.replace(/^\//, "");
  } catch {
    key = fileUrl.split("/").pop().split("?")[0];
  }
  if (!key) return;
  await s3
    .deleteObject({
      Bucket: process.env.R2_BUCKET_NAME,
      Key: key,
    })
    .promise();
};

module.exports = { uploadToS3, uploadToS3AsWebp, deleteFromS3 };
