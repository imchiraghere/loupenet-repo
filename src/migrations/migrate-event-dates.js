import mongoose from "mongoose";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

// Define a minimal schema for migration (to avoid circular imports)
const eventSchema = new mongoose.Schema({
  eventDate: Date,
  startDate: Date,
  endDate: Date,
}, { strict: false });

// Check if model already exists (important for reuse in tests or repeated calls)
const Event = mongoose.models.Event || mongoose.model("Event", eventSchema);

/**
 * Migrate existing events to use startDate/endDate fields
 *
 * For events that have eventDate but no startDate/endDate,
 * this migration sets startDate = eventDate and endDate = eventDate
 */
export async function migrateEventDates() {
  console.log("Starting event date migration...");

  // Find events needing migration
  const eventsToMigrate = await Event.countDocuments({
    eventDate: { $exists: true },
    startDate: { $exists: false }
  });

  console.log(`Found ${eventsToMigrate} events to migrate`);

  if (eventsToMigrate === 0) {
    console.log("No events need migration");
    return { modifiedCount: 0 };
  }

  // Perform migration using aggregation pipeline update
  const result = await Event.updateMany(
    {
      eventDate: { $exists: true },
      startDate: { $exists: false }
    },
    [
      {
        $set: {
          startDate: "$eventDate",
          endDate: "$eventDate"
        }
      }
    ]
  );

  console.log(`Migrated ${result.modifiedCount} events`);
  return result;
}

// Run as standalone script
// Handle both Unix and Windows path separators
const scriptPath = process.argv[1]?.replace(/\\/g, '/');
const moduleUrl = import.meta.url.replace('file:///', '').replace(/\\/g, '/');
const isMainModule = scriptPath && moduleUrl.endsWith(scriptPath.replace(/^\//, ''));

if (isMainModule) {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error("MONGODB_URI environment variable not set");
    console.log("Please set MONGODB_URI in your .env file or environment");
    process.exit(1);
  }

  console.log("Connecting to MongoDB...");
  mongoose.connect(uri)
    .then(() => {
      console.log("Connected to MongoDB");
      return migrateEventDates();
    })
    .then((result) => {
      console.log("Migration complete:", result);
      return mongoose.disconnect();
    })
    .then(() => {
      console.log("Disconnected from MongoDB");
      process.exit(0);
    })
    .catch(err => {
      console.error("Migration failed:", err);
      process.exit(1);
    });
}
