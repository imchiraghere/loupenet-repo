import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import User from "../models/User.js";
import AppError from "../utils/AppError.js";
import { asyncHandler } from "../middleware/errorHandler.js";

export const getUserConversations = asyncHandler(async (req, res, next) => {
  const { page = 1, limit = 20 } = req.query;
  const skip = (page - 1) * limit;

  const conversations = await Conversation.find({
    participants: req.userId,
    isActive: true,
  })
    .sort({ lastMessageAt: -1 })
    .skip(skip)
    .limit(parseInt(limit))
    .populate("participants", "username avatar firstName lastName")
    .populate("lastMessageBy", "username");

  const total = await Conversation.countDocuments({
    participants: req.userId,
    isActive: true,
  });

  res.status(200).json({
    success: true,
    data: {
      conversations,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
});

export const getMessages = asyncHandler(async (req, res, next) => {
  const { conversationId } = req.params;
  const { page = 1, limit = 20 } = req.query;
  const skip = (page - 1) * limit;

  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    return next(new AppError("Conversation not found", 404));
  }

  if (!conversation.participants.includes(req.userId)) {
    return next(new AppError("Not authorized to view this conversation", 403));
  }

  const messages = await Message.find({ conversationId })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit))
    .populate("senderId", "username avatar firstName lastName")
    .populate("recipientId", "username avatar firstName lastName");

  const total = await Message.countDocuments({ conversationId });

  res.status(200).json({
    success: true,
    data: {
      messages: messages.reverse(), // Reverse to show oldest first
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
});

export const sendMessage = asyncHandler(async (req, res, next) => {
  const { conversationId } = req.params;
  const { text, media } = req.body;

  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    return next(new AppError("Conversation not found", 404));
  }

  if (!conversation.participants.includes(req.userId)) {
    return next(new AppError("Not authorized to send message", 403));
  }

  const recipientId = conversation.participants.find(
    (p) => p.toString() !== req.userId.toString()
  );

  const message = await Message.create({
    conversationId,
    senderId: req.userId,
    recipientId,
    text,
    media,
  });

  // Update conversation last message
  conversation.lastMessage = text || "Media";
  conversation.lastMessageAt = new Date();
  conversation.lastMessageBy = req.userId;
  await conversation.save();

  await message.populate("senderId", "username avatar firstName lastName");

  res.status(201).json({
    success: true,
    data: { message },
  });
});

export const createConversation = asyncHandler(async (req, res, next) => {
  const { participantId } = req.body;

  if (participantId === req.userId.toString()) {
    return next(new AppError("Cannot create conversation with yourself", 400));
  }

  const participant = await User.findById(participantId);
  if (!participant) {
    return next(new AppError("User not found", 404));
  }

  // Check if conversation already exists
  let conversation = await Conversation.findOne({
    participants: { $all: [req.userId, participantId] },
  });

  if (conversation) {
    return res.status(200).json({
      success: true,
      data: { conversation },
    });
  }

  // Create new conversation
  conversation = await Conversation.create({
    participants: [req.userId, participantId],
  });

  await conversation.populate("participants", "username avatar firstName lastName");

  res.status(201).json({
    success: true,
    data: { conversation },
  });
});

export default {
  getUserConversations,
  getMessages,
  sendMessage,
  createConversation,
};