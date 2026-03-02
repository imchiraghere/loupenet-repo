import Conversation from "../../models/Conversation.js";
import Message from "../../models/Message.js";
import User from "../../models/User.js";
import { connectedUsers } from "../services/onlineUsers.js";

export default function chatEvents(socket, io) {
  // ============================================================================
  // 1️⃣ SEND MESSAGE (1-1 + GROUP)
  // ============================================================================
  socket.on("chat:send", async ({ conversationId, receiverId, content, sharedContent }) => {
    try {
      const senderId = socket.userId;
      let conversation;

      // 1️⃣ Handle conversation - find existing OR create new for 1-1
      if (conversationId) {
        // Existing conversation (1-1 or group)
        conversation = await Conversation.findById(conversationId);

        if (!conversation) {
          return socket.emit("chat:error", "Conversation not found");
        }

        // Verify sender is participant
        const isParticipant = conversation.participants.some(
          (p) => p.toString() === senderId.toString()
        );

        if (!isParticipant) {
          return socket.emit("chat:error", "You are not a participant");
        }
      } else if (receiverId) {
        // New 1-1 conversation - find or create
        conversation = await Conversation.findOne({
          participants: { $all: [senderId, receiverId] },
          isGroup: false,
        });

        if (!conversation) {
          // Create new 1-1 conversation
          conversation = await Conversation.create({
            participants: [senderId, receiverId],
            isGroup: false,
          });

          // Emit new conversation event to both users
          const newConversationData = await Conversation.findById(
            conversation._id
          ).populate("participants", "firstName lastName displayName avatar");

          emitToParticipants(io, [senderId, receiverId], "conversation:new", {
            conversation: newConversationData,
          });
        }
      } else {
        return socket.emit(
          "chat:error",
          "conversationId or receiverId required"
        );
      }

      // 2️⃣ Create message
      const message = await Message.create({
        conversationId: conversation._id,
        sender: senderId,
        receiver: conversation.isGroup
          ? null
          : getReceiverId(conversation, senderId),
        content: content || '',
        sharedContent: sharedContent ? {
          type: sharedContent.type,
          postId: sharedContent.postId,
          userId: sharedContent.userId,
          eventId: sharedContent.eventId,
          preview: sharedContent.preview,
        } : undefined,
        readBy: [senderId], // sender has already read it
      });

      // 3️⃣ Populate message with sender details
      const populatedMessage = await Message.findById(message._id)
        .populate("sender", "firstName lastName displayName avatar")
        .lean();

      // 4️⃣ Add receivers array for group messages
      if (conversation.isGroup) {
        // Get all participants except sender
        const receivers = conversation.participants.filter(
          (p) => p.toString() !== senderId.toString()
        );

        // Populate receiver details
        const receiverDetails = await User.find({
          _id: { $in: receivers },
        }).select("firstName lastName displayName avatar");

        populatedMessage.receivers = receiverDetails;
      } else {
        // For 1-1 chat, populate single receiver
        if (populatedMessage.receiver) {
          const receiverDetail = await User.findById(
            populatedMessage.receiver
          ).select("firstName lastName displayName avatar");
          populatedMessage.receivers = receiverDetail ? [receiverDetail] : [];
        }
      }

      // 4️⃣ Update conversation preview
      let lastMessageText;
      if (sharedContent) {
        lastMessageText = sharedContent.type === 'post'
          ? 'Shared a post'
          : sharedContent.type === 'profile'
            ? 'Shared a profile'
            : 'Shared an event';
      } else {
        lastMessageText = content;
      }
      conversation.lastMessage = lastMessageText;
      await conversation.save();

      // 5️⃣ Prepare conversation preview
      const conversationPreview = {
        _id: conversation._id,
        lastMessage: lastMessageText,
        updatedAt: conversation.updatedAt,
        sender: senderId,
        isGroup: conversation.isGroup,
      };

      // 6️⃣ Get all participant socket IDs (excluding sender)
      const participantSocketIds = getParticipantSockets(
        conversation.participants,
        senderId
      );

      // 7️⃣ Emit conversation update to ALL participants (including sender)
      emitToParticipants(
        io,
        conversation.participants,
        "conversation:update",
        conversationPreview
      );

      // 8️⃣ Emit message to sender
      socket.emit("chat:message", populatedMessage);

      // 9️⃣ Emit message to other participants
      participantSocketIds.forEach((socketId) => {
        io.to(socketId).emit("chat:message", populatedMessage);
      });
    } catch (err) {
      console.log("chat:send error:", err);
      socket.emit("chat:error", "Message failed");
    }
  });

  // ============================================================================
  // 2️⃣ MARK MESSAGES AS READ
  // ============================================================================
  socket.on("chat:read", async ({ conversationId }) => {
    try {
      const userId = socket.userId;
      // Mark all unread messages in this conversation as read
      await Message.updateMany(
        {
          conversationId,
          sender: { $ne: userId }, // don't mark own messages
          readBy: { $ne: userId }, // not already read
        },
        {
          $push: { readBy: userId },
          $set: { readAt: new Date() },
        }
      );

      // Find conversation to get participants
      const conversation = await Conversation.findById(conversationId);

      if (!conversation) return;

      // Notify all OTHER participants that this user read messages
      const otherParticipants = conversation.participants.filter(
        (p) => p.toString() !== userId.toString()
      );

      const participantSocketIds = getParticipantSockets(
        otherParticipants,
        null
      );

      participantSocketIds.forEach((socketId) => {
        io.to(socketId).emit("chat:read", {
          conversationId,
          reader: userId,
        });
      });
    } catch (err) {
      console.log("chat:read error:", err);
    }
  });

  // ============================================================================
  // 3️⃣ TYPING INDICATOR
  // ============================================================================
  socket.on("chat:typing", ({ conversationId }) => {
    const userId = socket.userId;

    // Emit to everyone in the conversation room
    socket.to(conversationId).emit("chat:typing", {
      conversationId,
      userId,
      typing: true,
    });
  });

  socket.on("chat:stopTyping", ({ conversationId }) => {
    const userId = socket.userId;

    socket.to(conversationId).emit("chat:stopTyping", {
      conversationId,
      userId,
      typing: false,
    });
  });

  // ============================================================================
  // 4️⃣ JOIN CONVERSATION ROOM (for typing indicators)
  // ============================================================================
  socket.on("chat:join", ({ conversationId }) => {
    socket.join(conversationId);
    console.log(`User ${socket.userId} joined conversation ${conversationId}`);
  });

  socket.on("chat:leave", ({ conversationId }) => {
    socket.leave(conversationId);
    console.log(`User ${socket.userId} left conversation ${conversationId}`);
  });
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Get receiver ID for 1-1 conversation
 */
function getReceiverId(conversation, senderId) {
  if (conversation.isGroup) return null;

  return conversation.participants.find(
    (p) => p.toString() !== senderId.toString()
  );
}

/**
 * Get all socket IDs for given participants (excluding excludeUserId)
 */
function getParticipantSockets(participants, excludeUserId = null) {
  const socketIds = [];

  participants.forEach((participantId) => {
    const participantIdStr = participantId.toString();

    // Skip excluded user
    if (excludeUserId && participantIdStr === excludeUserId.toString()) {
      return;
    }

    // Get all socket sessions for this user
    const userSockets = connectedUsers.get(participantIdStr);

    if (userSockets) {
      userSockets.forEach((socketId) => {
        socketIds.push(socketId);
      });
    }
  });

  return socketIds;
}

/**
 * Emit event to all participants (including all their sessions)
 */
function emitToParticipants(io, participants, eventName, data) {
  participants.forEach((participantId) => {
    const participantIdStr = participantId.toString();
    const userSockets = connectedUsers.get(participantIdStr);

    if (userSockets) {
      userSockets.forEach((socketId) => {
        io.to(socketId).emit(eventName, data);
      });
    }
  });
}