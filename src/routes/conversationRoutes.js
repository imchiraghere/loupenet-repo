import express from "express";
import {
  getUserConversations,
  createGroup,
  updateGroup,
  addMembers,
  removeMember,
  deleteGroup,
  leaveGroup,
  muteGroup,
  unmuteGroup,
  getMutedConversations,
  deleteConversation,
} from "../controllers/conversationController.js";
import { protect } from "../middleware/auth.js";
import { uploadMedia } from "../middleware/multerMiddleware.js";
import Conversation from "../models/Conversation.js";

const router = express.Router();

/**
 * Get all conversations (1–1 + groups) for logged-in user
 */
router.get("/get-user-conversations", protect, getUserConversations);

/**
 * Group CRUD
 */

// Create group
router.post("/group", protect, uploadMedia.single("groupImage"), createGroup);

// Update group (name / avatar)
router.put(
  "/group/:conversationId",
  protect,
  uploadMedia.single("groupImage"),
  updateGroup,
);

// Add member to group
router.post("/group/:conversationId/add-member", protect, addMembers);

// Remove member from group
router.delete(
  "/group/:conversationId/remove-member/:memberId",
  protect,
  removeMember,
);

// Delete group (only creator)
router.delete("/group/:conversationId", protect, deleteGroup);

// Leave group (user removes self)
router.post("/group/:conversationId/leave", protect, leaveGroup);

// Mute/unmute group notifications
router.post("/group/:conversationId/mute", protect, muteGroup);
router.delete("/group/:conversationId/mute", protect, unmuteGroup);

// Get user's muted conversations
router.get("/muted", protect, getMutedConversations);

// Get popular groups
router.get("/groups/popular", protect, async (req, res) => {
  try {
    const groups = await Conversation.find({ isGroup: true })
      .sort({ "participants.length": -1 })
      .limit(10)
      .populate("participants", "firstName lastName avatar username")
      .lean();

    res.json({
      success: true,
      groups: groups.map((g) => ({
        ...g,
        memberCount: g.participants.length,
      })),
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch popular groups" });
  }
});

// Get recommended groups
router.get("/groups/recommended", protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const userGroups = await Conversation.find(
      { isGroup: true, participants: userId },
      "_id"
    );
    const userGroupIds = userGroups.map((g) => g._id);

    const groups = await Conversation.find({
      isGroup: true,
      _id: { $nin: userGroupIds },
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate("participants", "firstName lastName avatar username")
      .lean();

    res.json({
      success: true,
      groups: groups.map((g) => ({
        ...g,
        memberCount: g.participants.length,
      })),
    });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch recommended groups" });
  }
});

// Join group
router.post("/groups/:groupId/join", protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const { groupId } = req.params;

    const group = await Conversation.findById(groupId);

    if (!group || !group.isGroup) {
      return res.status(404).json({ message: "Group not found" });
    }

    // Check if already member
    if (group.participants.map(String).includes(userId.toString())) {
      return res.status(400).json({ message: "Already a member of this group" });
    }

    // Add user to participants
    group.participants.push(userId);
    await group.save();

    // Populate before sending
    await group.populate("participants", "firstName lastName avatar username");

    res.json({
      success: true,
      message: "Joined group successfully",
      group,
    });
  } catch (err) {
    console.error("Join group error:", err);
    res.status(500).json({ message: "Failed to join group" });
  }
});

// Delete conversation (1-1 or group)
router.delete("/:conversationId", protect, deleteConversation);

export default router;
