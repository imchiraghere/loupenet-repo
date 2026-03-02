import User from "../../models/User.js";
import { connectedUsers, getSocketId } from "../services/onlineUsers.js";

export default function userEvents(socket, io) {
  const userId = socket.userId;

  // User joins (already tracked in io.js, but can emit welcome)
  socket.emit("user:connected", { userId });

  // Event to update availability
  socket.on("user:update-availability", async (data, callback) => {
    try {
      const { available } = data;

      if (typeof available !== "boolean") {
        return callback({ success: false, message: "Invalid value" });
      }

      // Update in DB
      const user = await User.findByIdAndUpdate(
        userId,
        { isAvailable: available },
        { new: true }
      );

      if (!user) {
        return callback({ success: false, message: "User not found" });
      }

      // Emit to admin panel in real-time
      //   emitAdminUpdate("user:update-openwork-status-changed", {
      //     userId,
      //     openForWork,
      //   });

      // Send response back to the user immediately
      callback({ success: true, user });
    } catch (err) {
      console.error(err);
      callback({ success: false, message: "Server error" });
    }
  });

  // Event to update special badge
  socket.on("user:update-special-badge", async (data, callback) => {
    try {
      const { specialBadge } = data;

      if (typeof specialBadge !== "boolean") {
        return callback({ success: false, message: "Invalid value" });
      }

      // Update in DB
      const user = await User.findByIdAndUpdate(
        userId,
        { hasSpecialBadge: specialBadge },
        { new: true }
      );

      if (!user) {
        return callback({ success: false, message: "User not found" });
      }

      // Emit to admin panel in real-time
      //   emitAdminUpdate("user:update-openwork-status-changed", {
      //     userId,
      //     openForWork,
      //   });

      // Send response back to the user immediately
      callback({ success: true, user });
    } catch (err) {
      console.error(err);
      callback({ success: false, message: "Server error" });
    }
  });

  // Event to update main group (for profile badge)
  socket.on("user:update-main-group", async (data, callback) => {
    try {
      const { groupId } = data;

      // groupId can be null to clear the main group
      if (groupId !== null && typeof groupId !== "string") {
        return callback({ success: false, message: "Invalid group ID" });
      }

      // Update in DB and populate the mainGroup
      const user = await User.findByIdAndUpdate(
        userId,
        { mainGroup: groupId || null },
        { new: true }
      ).populate("mainGroup", "name groupAvatar");

      if (!user) {
        return callback({ success: false, message: "User not found" });
      }

      // Send response back to the user immediately
      callback({ success: true, user: user.getPublicProfile() });
    } catch (err) {
      console.error(err);
      callback({ success: false, message: "Server error" });
    }
  });

  // Typing indicator example
  socket.on("user:typing", ({ receiverId, isTyping }) => {
    const receiverSocket = getSocketId(receiverId);
    if (receiverSocket) {
      io.to(receiverSocket).emit("user:typing", {
        from: userId,
        isTyping,
      });
    }
  });

  // Online/offline presence
  socket.on("user:get-online-status", ({ targetUserId }) => {
    const isOnline = connectedUsers.has(targetUserId);
    socket.emit("user:online-status", {
      userId: targetUserId,
      online: isOnline,
    });
  });

  // follow/unfollow real-time updates
  socket.on("user:follow", async (data, callback) => {
    console.log("SOKCETTE FOLLOWW :", data);

    try {
      const { userId, targetUserId } = data;

      if (!userId || !targetUserId) {
        return callback({ success: false, message: "Invalid data" });
      }

      if (userId === targetUserId) {
        return callback({ success: false, message: "Cannot follow yourself" });
      }

      // ✔ Get user details to send in notification
      const sender = await User.findById(userId).select(
        "firstName lastName displayName username avatar"
      );

      if (!sender) {
        return callback({ success: false, message: "Sender not found" });
      }

      const alreadyFollowing = await User.exists({
        _id: userId,
        following: targetUserId,
      });

      if (!alreadyFollowing) {
        await User.findByIdAndUpdate(userId, {
          $addToSet: { following: targetUserId },
          $inc: { "stats.followingCount": 1 },
        });

        await User.findByIdAndUpdate(targetUserId, {
          $addToSet: { followers: userId },
          $inc: { "stats.followersCount": 1 },
        });
      }

      // Save in DB
      // await Notification.create({
      //   sender: userId,
      //   receiver: targetUserId,
      //   type: "follow",
      //   message: "started following you",
      // });

      const targetSocket = getSocketId(targetUserId);

      if (targetSocket) {
        const senderProfile = sender.getPublicProfile();

        io.to(targetSocket).emit("user:followed", {
          by: userId,
          name:
            senderProfile.displayName ||
            `${senderProfile.firstName} ${senderProfile.lastName}`,
          username: senderProfile.username,
          avatar: senderProfile.avatar, // FULL URL HERE
          type: "follow",
          message: "started following you",
          time: new Date(),
        });
      }

      callback({ success: true, message: "Followed successfully" });
    } catch (error) {
      console.error("Follow Error:", error);
      callback({ success: false, message: "Server error" });
    }
  });

  socket.on("user:unfollow", async (data, callback) => {
    try {
      const { userId, targetUserId } = data;

      if (!userId || !targetUserId) {
        return callback({ success: false, message: "Invalid data" });
      }

      const sender = await User.findById(userId).select(
        "firstName lastName displayName username avatar"
      );

      if (!sender) {
        return callback({ success: false, message: "Sender not found" });
      }

      const wasFollowing = await User.exists({
        _id: userId,
        following: targetUserId,
      });

      if (wasFollowing) {
        await User.findByIdAndUpdate(userId, {
          $pull: { following: targetUserId },
          $inc: { "stats.followingCount": -1 },
        });

        await User.findByIdAndUpdate(targetUserId, {
          $pull: { followers: userId },
          $inc: { "stats.followersCount": -1 },
        });
      }

      // Save notification (optional)
      await Notification.create({
        sender: userId,
        receiver: targetUserId,
        type: "unfollow",
        message: "unfollowed you",
      });

      // ------------------------
      // REAL-TIME PUSH
      // ------------------------
      const targetSocket = getSocketId(targetUserId);

      if (targetSocket) {
        io.to(targetSocket).emit("user:unfollowed", {
          by: userId,
          name: sender.displayName || `${sender.firstName} ${sender.lastName}`,
          username: sender.username || null,
          avatar: sender.avatar || null,
          type: "unfollow",
          message: "unfollowed you",
          time: new Date(),
        });
      }

      callback({ success: true, message: "Unfollowed successfully" });
    } catch (error) {
      console.error("Unfollow Error:", error);
      callback({ success: false, message: "Server error" });
    }
  });

  // Custom events can be added here as needed, e.g., profile update, story view, etc.
}
