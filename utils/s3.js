const { S3Client, DeleteObjectCommand } = require("@aws-sdk/client-s3");
const { Upload } = require("@aws-sdk/lib-storage");
const { v4: uuidv4 } = require("uuid");
const path = require("path");
const sharp = require("sharp");
const dotenv = require("dotenv");
dotenv.config();

const s3 = new S3Client({
  region: "auto",
  endpoint: process.env.R2_ENDPOINT,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
  requestChecksumCalculation: "WHEN_REQUIRED",
});

const uploadToS3 = async (file) => {
  const fileExtension = path.extname(file.originalname);
  const key = `${uuidv4()}${fileExtension}`;

  await new Upload({
    client: s3,
    params: {
      Bucket: process.env.R2_BUCKET_NAME,
      Key: key,
      Body: file.buffer,
      ContentType: file.mimetype,
    },
  }).done();

  return `${process.env.R2_PUBLIC_URL}/${key}`;
};

const uploadToS3AsWebp = async (
  file,
  { maxWidth = 1200, quality = 82 } = {},
) => {
  const webpBuffer = await sharp(file.buffer)
    .resize({
      width: maxWidth,
      withoutEnlargement: true,
    })
    .webp({ quality })
    .toBuffer();

  const key = `${uuidv4()}.webp`;

  console.log({
    endpoint: process.env.R2_ENDPOINT,
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKeyExists: !!process.env.R2_SECRET_ACCESS_KEY,
    bucket: process.env.R2_BUCKET_NAME,
  });

  await new Upload({
    client: s3,
    params: {
      Bucket: process.env.R2_BUCKET_NAME,
      Key: key,
      Body: webpBuffer,
      ContentType: "image/webp",
    },
  }).done();

  return `${process.env.R2_PUBLIC_URL}/${key}`;
};

const deleteFromS3 = async (fileUrl) => {
  const key = fileUrl.split("/").pop();

  await s3.send(
    new DeleteObjectCommand({
      Bucket: process.env.R2_BUCKET_NAME,
      Key: key,
    }),
  );
};

module.exports = {
  uploadToS3,
  uploadToS3AsWebp,
  deleteFromS3,
};
