import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },

    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    content: {
      type: String,
      required: function() {
        return !this.sharedContent;
      },
      trim: true,
    },

    sharedContent: {
      type: {
        type: String,
        enum: ['post', 'profile', 'event'],
      },
      postId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Post',
      },
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
      eventId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Event',
      },
      preview: {
        title: String,      // Author name or username
        subtitle: String,   // Caption snippet or @username
        imageUrl: String,   // Thumbnail URL
        mediaType: String,  // 'image' or 'video'
      },
    },

    readBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    readAt: Date,

    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true, // createdAt, updatedAt
  }
);

// 🔥 Important indexes for performance
messageSchema.index({ conversationId: 1, createdAt: -1 });
messageSchema.index({ sender: 1 });
messageSchema.index({ receiver: 1 });
messageSchema.index({ isRead: 1 });

const Message = mongoose.model("Message", messageSchema);

export default Message;
