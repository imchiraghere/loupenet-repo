import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

export const getConversationMessages = async (req, res) => {
  try {
    const userId = req.user._id;
    const { conversationId } = req.params;

    // pagination query params
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 40;

    const skip = (page - 1) * limit;

    // 1️⃣ Ensure conversation exists
    const conversation = await Conversation.findById(conversationId);

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    // 2️⃣ Ensure user is participant
    const isParticipant = conversation.participants.some(
      (p) => p.toString() === userId.toString(),
    );

    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to view this conversation",
      });
    }

    // 3️⃣ Fetch messages (latest → oldest)

    const query = {
      conversationId,
      isDeleted: false, // 👈 KEY LINE
    };

    const messages = await Message.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // 4️⃣ Count total messages
    const totalMessages = await Message.countDocuments({ conversationId });

    res.status(200).json({
      success: true,
      page,
      limit,
      totalMessages,
      hasMore: skip + messages.length < totalMessages,
      messages,
    });
  } catch (err) {
    console.error("Message fetch error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to fetch messages",
    });
  }
};

export const markAsRead = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { userIds } = req.body;
    console.log("markAsRead", userIds);

    if (!Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "userIds array is required",
      });
    }

    const result = await Message.updateMany(
      {
        conversationId,
        readBy: { $nin: userIds }, // only messages not yet read by these users
        isDeleted: false,
      },
      {
        $addToSet: {
          readBy: { $each: userIds }, // 👈 push upcoming ids
        },
        $set: {
          readAt: new Date(), // optional, last read timestamp
        },
      },
    );

    res.json({
      success: true,
      updated: result.modifiedCount,
    });
  } catch (err) {
    console.error("Mark read error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to mark messages as read",
    });
  }
};

export const deleteMessage = async (req, res) => {
  try {
    const userId = req.user._id;
    const { messageId } = req.params;

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found",
      });
    }

    // Only allow deletion if user is sender
    if (message.sender.toString() !== userId.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own messages",
      });
    }

    // Mark as deleted instead of removing (soft delete)
    message.isDeleted = true;
    message.deletedAt = new Date();
    await message.save();

    res.json({
      success: true,
      message: "Message deleted successfully",
      messageId: messageId,
    });
  } catch (err) {
    console.log("Delete message error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to delete message",
    });
  }
};
