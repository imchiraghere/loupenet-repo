import Notification from "../models/Notification.js";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import { asyncHandler } from "../middleware/errorHandler.js";
import { sendPushNotification } from "../services/sendNotification.js";

export const TestNotfication = asyncHandler(async (req, res, next) => {
  console.log("REQQ BODYY ::", req?.body);
  const { deviceToken, title, body, data } = req.body;

  if (!deviceToken) {
    return res.status(400).json({ message: "Device token required" });
  }

  const result = await sendPushNotification(deviceToken, title, body, data);

  if (result.success) {
    return res.status(200).json({
      message: "Notification sent",
      response: result.response,
    });
  } else {
    return res.status(500).json({
      message: "Failed to send notification",
      error: result.error,
    });
  }
});

export const getNotifications = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20, unreadOnly = false } = req.query;

  // Fetch current user's blockList to filter notifications
  const user = await User.findById(req.userId).select("blockList").lean();
  const blockedUsers = user?.blockList || [];

  const skip = (page - 1) * limit;

  const query = { recipient: req.userId };
  if (unreadOnly === "true") {
    query.isRead = false;
  }
  // Filter out notifications from blocked users
  if (blockedUsers.length > 0) {
    query.actor = { $nin: blockedUsers };
  }

  const notifications = await Notification.find(query)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit))
    .populate("actor", "username avatar")
    .populate("relatedId");

  const total = await Notification.countDocuments(query);

  res.status(200).json({
    success: true,
    data: {
      notifications,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
      },
    },
  });
});

export const markAsRead = asyncHandler(async (req, res, next) => {
  const { notificationId } = req.params;

  const notification = await Notification.findById(notificationId);

  if (!notification) {
    return next(new AppError("Notification not found", 404));
  }

  if (!notification.recipient.equals(req.userId)) {
    return next(new AppError("Not authorized", 403));
  }

  notification.isRead = true;
  notification.readAt = new Date();
  await notification.save();

  res.status(200).json({
    success: true,
    message: "Notification marked as read",
  });
});

export const markAllAsRead = asyncHandler(async (req, res, next) => {
  await Notification.updateMany(
    { recipient: req.userId, isRead: false },
    { isRead: true, readAt: new Date() }
  );

  res.status(200).json({
    success: true,
    message: "All notifications marked as read",
  });
});

export const deleteNotification = asyncHandler(async (req, res, next) => {
  const { notificationId } = req.params;

  const notification = await Notification.findById(notificationId);

  if (!notification) {
    return next(new AppError("Notification not found", 404));
  }

  if (!notification.recipient.equals(req.userId)) {
    return next(new AppError("Not authorized", 403));
  }

  await Notification.findByIdAndDelete(notificationId);

  res.status(200).json({
    success: true,
    message: "Notification deleted",
  });
});

export const getUnreadCount = asyncHandler(async (req, res, next) => {
  const unreadCount = await Notification.countDocuments({
    recipient: req.userId,
    isRead: false,
  });

  res.status(200).json({
    success: true,
    data: { unreadCount },
  });
});

export default {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  getUnreadCount,
};
