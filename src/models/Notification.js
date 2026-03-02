import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: [
        'like',
        'comment',
        'follow',
        'mention',
        'reply',
        'message',
        'story_view',
        'post_share',
        'reel_share',
        'follow_request',
         "comment_like"
      ],
      required: true,
    },
    relatedModel: {
      type: String,
      enum: ['Post', 'Comment', 'User', 'Story', 'Reel', 'Message'],
    },
    relatedId: mongoose.Schema.Types.ObjectId,
    title: String,
    message: {
      type: String,
      required: true,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    readAt: Date,
    actionUrl: String,
  },
  {
    timestamps: true,
  }
);

// IMPORTANT: Proper indexes for performance (schema.index() is required, not schema options)
notificationSchema.index({ recipient: 1, createdAt: -1 }); // User's notifications sorted by date
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 }); // Unread notifications
notificationSchema.index({ createdAt: -1 });               // General sorting

const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
