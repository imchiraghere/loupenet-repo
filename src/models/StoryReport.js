import mongoose from "mongoose";

const reportSchema = new mongoose.Schema(
  {
    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    storyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Story",
      required: true,
    },

    storyAuthorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    reason: {
      type: String,
      enum: [
        "inappropriate",
        "spam",
        "harassment",
        "hate",
        "copyright",
        "other",
      ],
      required: true,
    },

    comment: {
      type: String,
      maxlength: 500,
      default: "",
    },

    status: {
      type: String,
      enum: ["pending", "reviewed", "resolved", "dismissed"],
      default: "pending",
    },

    action: {
      type: String,
      enum: ["none", "removed", "warned", "suspended"],
      default: "none",
    },

    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    reviewedAt: {
      type: Date,
      default: null,
    },

    notes: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
    indexes: [
      { storyId: 1 },
      { reportedBy: 1, storyId: 1 },
      { status: 1 },
      { createdAt: -1 },
    ],
  }
);

const StoryReport = mongoose.model("StoryReport", reportSchema);
export default StoryReport;
