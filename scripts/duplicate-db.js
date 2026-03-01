/**
 * Duplicate the current MongoDB database to a new database (e.g. test-datahub-copy).
 * The original database is never modified. Use the copy for testing.
 *
 * Usage: node scripts/duplicate-db.js [target-suffix]
 * Default suffix: "-copy"  =>  test-datahub  →  test-datahub-copy
 * Example: node scripts/duplicate-db.js -testing  =>  test-datahub-testing
 *
 * Requires: .env with MONGO_URI set (same as server).
 */

require("dotenv").config({ path: require("path").resolve(__dirname, "../.env") });
const mongoose = require("mongoose");

const SUFFIX = process.argv[2] || "-copy";
const BATCH_SIZE = 1000;

function getDbNameFromUri(uri) {
  const u = new URL(uri);
  const name = (u.pathname || "/").slice(1).replace(/\/$/, "") || "test";
  return name;
}

function getTargetUri(uri, targetDbName) {
  const u = new URL(uri);
  u.pathname = "/" + targetDbName;
  return u.toString();
}

async function copyCollection(sourceDb, targetDb, name) {
  const count = await sourceDb.collection(name).countDocuments();
  if (count === 0) return 0;

  const cursor = sourceDb.collection(name).find({});
  let inserted = 0;
  let batch = [];

  for await (const doc of cursor) {
    batch.push(doc);
    if (batch.length >= BATCH_SIZE) {
      await targetDb.collection(name).insertMany(batch);
      inserted += batch.length;
      batch = [];
    }
  }
  if (batch.length > 0) {
    await targetDb.collection(name).insertMany(batch);
    inserted += batch.length;
  }
  return inserted;
}

async function main() {
  const rawUri = (process.env.MONGO_URI || "").trim();
  if (!rawUri) {
    console.error("MONGO_URI is not set in .env");
    process.exit(1);
  }

  const sourceDbName = getDbNameFromUri(rawUri);
  const targetDbName = sourceDbName + (SUFFIX.startsWith("-") ? SUFFIX : "-" + SUFFIX);

  if (sourceDbName === targetDbName) {
    console.error("Source and target database names are the same. Use a different suffix.");
    process.exit(1);
  }

  console.log("Source DB:", sourceDbName);
  console.log("Target DB:", targetDbName);
  console.log("Connecting...");

  await mongoose.connect(rawUri, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  });

  const sourceDb = mongoose.connection.db;
  const targetConn = mongoose.connection.useDb(targetDbName);
  const targetDb = targetConn.db;

  const collections = await sourceDb.listCollections().toArray();
  const names = collections
    .map((c) => c.name)
    .filter((n) => !n.startsWith("system."));

  console.log("Dropping target DB (clean copy)...");
  await targetDb.dropDatabase();

  let totalDocs = 0;
  for (const name of names) {
    const n = await copyCollection(sourceDb, targetDb, name);
    totalDocs += n;
    console.log("  " + name + ": " + n + " documents");
  }

  console.log("Done. Total documents copied: " + totalDocs);
  console.log("\nTo use the copy for testing, set in .env:");
  console.log("  MONGO_URI=" + getTargetUri(rawUri, targetDbName));
  console.log("(Revert MONGO_URI to the original value for production.)");

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
