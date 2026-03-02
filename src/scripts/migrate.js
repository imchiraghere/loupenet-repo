/**
 * Migration script: Rename niche-specific fields to generic names.
 *
 * Renames:
 *   isOpenforWork              -> isAvailable
 *   isRealMagician             -> hasSpecialBadge
 *   profileSetup.creativePersona -> profileSetup.persona
 *   profileSetup.designMilestone -> profileSetup.milestone
 *
 * Idempotent: only renames fields that still exist under the old name.
 *
 * Usage:
 *   node scripts/migrate-niche-fields.js
 */

import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import mongoose from "mongoose";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, "../.env") });

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://localhost:27017/guildlink";

const renames = [
  { from: "isOpenforWork", to: "isAvailable" },
  { from: "isRealMagician", to: "hasSpecialBadge" },
  { from: "profileSetup.creativePersona", to: "profileSetup.persona" },
  { from: "profileSetup.designMilestone", to: "profileSetup.milestone" },
];

async function migrate() {
  console.log(`Connecting to ${MONGODB_URI} ...`);
  await mongoose.connect(MONGODB_URI);
  console.log("Connected.");

  const db = mongoose.connection.db;
  const collection = db.collection("users");

  for (const { from, to } of renames) {
    // Only rename documents where the old field exists (idempotent)
    const filter = { [from]: { $exists: true } };
    const update = { $rename: { [from]: to } };

    const result = await collection.updateMany(filter, update);
    console.log(
      `Renamed "${from}" -> "${to}": ${result.modifiedCount} document(s) updated.`
    );
  }

  console.log("Migration complete.");
  await mongoose.disconnect();
}

migrate().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
