import mongoose from "mongoose";

const storySchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    mediaType: {
      type: String,
      enum: ["image", "video"],
      required: function() {
        return !this.sharedPost;  // Only required if no sharedPost
      },
    },

    // 🖼 IMAGE STORY
    image: {
      url: String,
      thumbnail: String,
    },

    // 🎥 VIDEO STORY (Reel-style)
    video: {
      provider: {
        type: String,
        enum: ["vimeo"],
      },
      videoId: String,
      embedUrl: String,
      url: String,
      thumbnail: String,
      duration: Number,
      resolution: String,
    },

    caption: {
      type: String,
      maxlength: 500,
      default: "",
    },

    // 📤 SHARED POST (instead of media)
    sharedPost: {
      postId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Post',
      },
      preview: {
        authorName: String,       // Original author's display name
        authorUsername: String,   // @username
        authorAvatar: String,     // Avatar URL
        caption: String,          // Caption snippet (first 100 chars)
        imageUrl: String,         // First media thumbnail
        mediaType: String,        // 'image' or 'video'
      },
    },

    viewedBy: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
        viewedAt: { type: Date, default: Date.now },
      },
    ],

    allowsReplies: {
      type: Boolean,
      default: true,
    },

    allowsSharing: {
      type: Boolean,
      default: true,
    },

    expiresAt: {
      type: Date,
      required: true,
      index: { expires: 0 }, // auto delete after expiry
    },

    stats: {
      viewsCount: { type: Number, default: 0 },
      repliesCount: { type: Number, default: 0 },
      sharesCount: { type: Number, default: 0 },
    },

    // 🔒 SOFT DELETE
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },

    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    indexes: [{ author: 1, createdAt: -1 }, { expiresAt: 1 }],
  }
);

const Story = mongoose.model("Story", storySchema);
export default Story;
