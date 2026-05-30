const AWS = require("aws-sdk");
const { v4: uuidv4 } = require("uuid");
const path = require("path");

const s3 = new AWS.S3({
  endpoint: process.env.R2_ENDPOINT,
  accessKeyId: process.env.R2_ACCESS_KEY_ID,
  secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  signatureVersion: "v4",
  region: "auto",
});

const uploadToR2 = async (file) => {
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

const deleteFromR2 = async (fileUrl) => {
  const key = fileUrl.split("/").pop();

  await s3
    .deleteObject({
      Bucket: process.env.R2_BUCKET_NAME,
      Key: key,
    })
    .promise();
};

module.exports = {
  uploadToR2,
  deleteFromR2,
};
