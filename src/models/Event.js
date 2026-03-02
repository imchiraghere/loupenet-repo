import mongoose from "mongoose";

const eventSchema = new mongoose.Schema(
  {
    // Event Title
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    // Event Description / Note
    note: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    // Category (static + custom allowed)
    category: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },

    // Location
    location: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    // Event Start Date (first day of event)
    startDate: {
      type: Date,
      required: true,
    },

    // Event End Date (last day of event)
    endDate: {
      type: Date,
      required: true,
    },

    // Legacy: Event Date (kept for backward compatibility during migration)
    eventDate: {
      type: Date,
      required: false,
    },

    // Time range
    time: {
      from: {
        type: String, // e.g. "10:30"
        required: true,
      },
      to: {
        type: String, // e.g. "12:00"
        required: true,
      },
    },

    // Members (selected from followers/following)
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    // Created By (event owner)
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true, // createdAt & updatedAt
  }
);

// Indexes for efficient date range queries
eventSchema.index({ startDate: 1, endDate: 1 });
eventSchema.index({ createdBy: 1, startDate: 1 });

const Event = mongoose.model("Event", eventSchema);
export default Event;
