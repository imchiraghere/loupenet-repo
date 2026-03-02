import mongoose from "mongoose";

const postSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    caption: {
      type: String,
      maxlength: 2200,
      default: "",
    },
    media: [
      {
        url: { type: String, required: true },
        type: { type: String, enum: ["image", "video"], required: true },
        thumbnail: String,
        duration: Number, // for videos in seconds
        altText: String,
      },
    ],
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
    location: {
      name: String,
      coordinates: {
        latitude: Number,
        longitude: Number,
      },
    },
    tags: {
      users: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
        },
      ],
      hashtags: [String],
    },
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
    allowComments: {
      type: Boolean,
      default: true,
    },
    allowLikes: {
      type: Boolean,
      default: true,
    },
    stats: {
      likesCount: { type: Number, default: 0 },
      commentsCount: { type: Number, default: 0 },
      sharesCount: { type: Number, default: 0 },
      viewsCount: { type: Number, default: 0 },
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

    restrictReson: {
      type: String,
      maxlength: 2200,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

// IMPORTANT: Proper indexes for performance (schema.index() is required, not schema options)
postSchema.index({ author: 1, createdAt: -1 }); // Feed queries by author
postSchema.index({ author: 1, visibility: 1, createdAt: -1 }); // Filtered feed queries
postSchema.index({ visibility: 1, createdAt: -1 }); // Recommended/explore feed
postSchema.index({ createdAt: -1 }); // General sorting
postSchema.index({ "tags.hashtags": 1 }); // Hashtag search

const Post = mongoose.model("Post", postSchema);
export default Post;
