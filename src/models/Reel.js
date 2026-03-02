import mongoose from "mongoose";

const reelSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    video: {
      provider: {
        type: String,
        enum: ["vimeo"],
        default: "vimeo",
      },
      videoId: {
        type: String,
        required: true,
      },
      embedUrl: {
        type: String,
        required: true,
      },
      url: String,
      thumbnail: String,
      duration: Number,
      resolution: String,
    },
    caption: {
      type: String,
      maxlength: 2200,
      default: "",
    },
    music: {
      title: String,
      artist: String,
      url: String,
    },
    effects: [String],
    likes: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    comments: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Comment",
      },
    ],
    shares: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        sharedAt: { type: Date, default: Date.now },
      },
    ],
    savedBy: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    visibility: {
      type: String,
      enum: ["public", "private", "friends"],
      default: "public",
    },
    stats: {
      viewsCount: { type: Number, default: 0 },
      likesCount: { type: Number, default: 0 },
      commentsCount: { type: Number, default: 0 },
      sharesCount: { type: Number, default: 0 },
      savesCount: { type: Number, default: 0 },
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    isRestricted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

// IMPORTANT: Proper indexes for performance (schema.index() is required, not schema options)
reelSchema.index({ author: 1, createdAt: -1 }); // User's reels
reelSchema.index({ author: 1, visibility: 1, createdAt: -1 }); // Filtered reels
reelSchema.index({ visibility: 1, createdAt: -1 }); // Recommended feed
reelSchema.index({ createdAt: -1 }); // General sorting

const Reel = mongoose.model("Reel", reelSchema);
export default Reel;
