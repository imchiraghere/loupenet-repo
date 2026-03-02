import Conversation from "../models/Conversation.js";
import User from "../models/User.js";
import { uploadFile } from "../utils/uploadService.js";

export const getUserConversations = async (req, res) => {
  try {
    const userId = req.user._id;

    // Fetch user's blockList to filter out blocked users' conversations
    const user = await User.findById(userId).select("blockList").lean();
    const blockedUsers = user?.blockList || [];

    const conversations = await Conversation.aggregate([
      {
        $match: {
          participants: userId,
          // For 1-1 chats, filter out conversations with blocked users
          // Group chats are always shown
          $or: [
            { isGroup: true },
            {
              isGroup: { $ne: true },
              participants: { $nin: blockedUsers },
            },
          ],
        },
      },

      // Join messages
      // {
      //   $lookup: {
      //     from: "messages",
      //     localField: "_id",
      //     foreignField: "conversationId",
      //     as: "messages",
      //   },
      // },

      {
        $lookup: {
          from: "messages",
          let: { conversationId: "$_id" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$conversationId", "$$conversationId"] },
                    { $eq: ["$isDeleted", false] }, // ✅ ONLY NON-DELETED
                  ],
                },
              },
            },
          ],
          as: "messages",
        },
      },

      {
        $addFields: {
          messages: {
            $sortArray: { input: "$messages", sortBy: { createdAt: 1 } },
          },

          // ✅ UPDATED: Count unread for BOTH 1-1 and group
          unreadCount: {
            $size: {
              $filter: {
                input: "$messages",
                as: "m",
                cond: {
                  $and: [
                    { $ne: ["$$m.sender", userId] }, // not sent by me
                    { $not: { $in: [userId, "$$m.readBy"] } }, // I haven't read it
                  ],
                },
              },
            },
          },

          lastMessage: {
            $arrayElemAt: [
              {
                $sortArray: {
                  input: "$messages",
                  sortBy: { updatedAt: -1 },
                },
              },
              0,
            ],
          },
        },
      },

      // Join participants
      {
        $lookup: {
          from: "users",
          localField: "participants",
          foreignField: "_id",
          as: "participantDetails",
        },
      },

      // ✅ UPDATED: Handle both 1-1 and group
      {
        $addFields: {
          // For 1-1: get the other user
          // For group: get all participants
          userInfo: {
            $cond: {
              if: "$isGroup",
              then: null, // groups don't need userInfo
              else: {
                $let: {
                  vars: {
                    filtered: {
                      $filter: {
                        input: "$participantDetails",
                        as: "p",
                        cond: { $ne: ["$$p._id", userId] },
                      },
                    },
                  },
                  in: {
                    _id: { $first: "$$filtered._id" },
                    firstName: { $first: "$$filtered.firstName" },
                    lastName: { $first: "$$filtered.lastName" },
                    displayName: { $first: "$$filtered.displayName" },
                    avatar: { $first: "$$filtered.avatar" },
                    username: { $first: "$$filtered.username" },
                    phone: { $first: "$$filtered.phone" },
                    callingCode: { $first: "$$filtered.callingCode" },
                  },
                },
              },
            },
          },

          // For groups: return participant details
          participants: {
            $cond: {
              if: "$isGroup",
              then: {
                $map: {
                  input: "$participantDetails",
                  as: "p",
                  in: {
                    _id: "$$p._id",
                    firstName: "$$p.firstName",
                    lastName: "$$p.lastName",
                    displayName: "$$p.displayName",
                    avatar: "$$p.avatar",
                    username: "$$p.username",
                  },
                },
              },
              else: "$$REMOVE", // remove for 1-1
            },
          },
        },
      },

      // Final projection
      {
        $project: {
          participantDetails: 0,
          messages: 0,
        },
      },

      { $sort: { updatedAt: -1 } },
    ]);

    res.status(200).json({
      success: true,
      conversations,
    });
  } catch (err) {
    console.error("Conversation fetch error:", err);
    res.status(500).json({
      success: false,
      message: "Failed to fetch conversations",
    });
  }
};

export const createGroup = async (req, res) => {
  try {
    const userId = req?.user._id;
    const { name, participants } = req.body;
    // console.log("RES BODYY ::", req?.body);
    let AllPart = JSON.parse(participants);
    // console.log("ALL PARRT ::", AllPart);
    // console.log("ALL PARRT ::", req?.file);

    let groupAvatar;

    if (req?.file) {
      groupAvatar = await uploadFile({
        file: req?.file,
        userId: req?.userId,
        type: "group", // 👈 change to reels / stories / videos
      });

      // console.log("GROUP VATART :", groupAvatar);
    }

    // validations
    if (!name) {
      return res.status(400).json({ message: "Group name is required" });
    }

    if (!AllPart || AllPart.length < 2) {
      return res.status(400).json({
        message: "Group must have at least 2 members",
      });
    }

    if (AllPart.length > 50) {
      return res.status(400).json({
        message: "Group can have maximum 50 members",
      });
    }

    // include creator if not present
    if (!AllPart.includes(userId.toString())) {
      AllPart.push(userId);
    }

    const group = await Conversation.create({
      participants: AllPart,
      isGroup: true,
      name,
      groupAvatar: groupAvatar?.url || null,
      admins: [userId],
      createdBy: userId,
    });

    // console.log("Group created:", group);

    res.status(201).json({
      success: true,
      group,
    });
  } catch (err) {
    console.error("Create group error:", err);
    res.status(500).json({ message: "Failed to create group" });
  }
};

export const updateGroup = async (req, res) => {
  try {
    const userId = req.user._id;
    const { conversationId } = req.params;
    const { name } = req.body;

    const group = await Conversation.findById(conversationId);

    if (!group || !group.isGroup) {
      return res.status(404).json({ message: "Group not found" });
    }

    // ✅ only admin can update
    if (!group.admins.includes(userId)) {
      return res.status(403).json({ message: "Admin access required" });
    }

    // ✅ update name
    if (name) {
      group.name = name;
    }

    // ✅ update group avatar (same as createGroup)
    if (req?.file) {
      const uploadedAvatar = await uploadFile({
        file: req.file,
        userId: userId,
        type: "group",
      });

      group.groupAvatar = uploadedAvatar?.url || group.groupAvatar;
    }

    await group.save();

    res.json({
      success: true,
      group,
    });
  } catch (err) {
    console.error("Update group error:", err);
    res.status(500).json({ message: "Failed to update group" });
  }
};

export const addMembers = async (req, res) => {
  try {
    const userId = req.user._id.toString();
    const { conversationId } = req.params;
    const { memberIds } = req.body;

    if (!Array.isArray(memberIds) || memberIds.length === 0) {
      return res.status(400).json({ message: "memberIds must be an array" });
    }

    const group = await Conversation.findById(conversationId);

    if (!group || !group.isGroup) {
      return res.status(404).json({ message: "Group not found" });
    }

    if (!group.admins.map(String).includes(userId)) {
      return res.status(403).json({ message: "Admin access required" });
    }

    const existingMembers = new Set(group.participants.map(String));

    const newMembers = memberIds.filter((id) => !existingMembers.has(id));

    if (group.participants.length + newMembers.length > 50) {
      return res.status(400).json({
        message: "Adding these members exceeds group limit",
      });
    }

    group.participants.push(...newMembers);
    await group.save();

    res.json({
      success: true,
      addedCount: newMembers.length,
      participants: group.participants,
    });
  } catch (err) {
    console.error("Add members error:", err);
    res.status(500).json({ message: "Failed to add members" });
  }
};

export const removeMember = async (req, res) => {
  try {
    const userId = req.user._id;
    const { conversationId, memberId } = req.params;

    const group = await Conversation.findById(conversationId);

    if (!group || !group.isGroup) {
      return res.status(404).json({ message: "Group not found" });
    }

    if (!group.admins.includes(userId)) {
      return res.status(403).json({ message: "Admin access required" });
    }

    group.participants = group.participants.filter(
      (id) => id.toString() !== memberId,
    );

    // also remove from admins
    group.admins = group.admins.filter((id) => id.toString() !== memberId);

    await group.save();

    res.json({
      success: true,
      participants: group.participants,
    });
  } catch (err) {
    console.error("Remove member error:", err);
    res.status(500).json({ message: "Failed to remove member" });
  }
};

export const deleteGroup = async (req, res) => {
  try {
    const userId = req.user._id;
    const { conversationId } = req.params;

    const group = await Conversation.findById(conversationId);

    if (!group || !group.isGroup) {
      return res.status(404).json({ message: "Group not found" });
    }

    if (group.createdBy.toString() !== userId.toString()) {
      return res.status(403).json({
        message: "Only group creator can delete group",
      });
    }

    await Conversation.findByIdAndDelete(conversationId);

    res.json({
      success: true,
      message: "Group deleted successfully",
    });
  } catch (err) {
    console.error("Delete group error:", err);
    res.status(500).json({ message: "Failed to delete group" });
  }
};

export const leaveGroup = async (req, res) => {
  try {
    const userId = req.user._id;
    const { conversationId } = req.params;

    const group = await Conversation.findById(conversationId);

    if (!group || !group.isGroup) {
      return res.status(404).json({ message: "Group not found" });
    }

    // Creator cannot leave (must delete group instead)
    if (group.createdBy.toString() === userId.toString()) {
      return res.status(403).json({
        message: "Group creator cannot leave. Delete the group instead.",
      });
    }

    // Check if user is actually in the group
    if (!group.participants.map(String).includes(userId.toString())) {
      return res
        .status(400)
        .json({ message: "You are not a member of this group" });
    }

    // Remove user from participants
    group.participants = group.participants.filter(
      (id) => id.toString() !== userId.toString(),
    );

    // Remove from admins if they were admin
    group.admins = group.admins.filter(
      (id) => id.toString() !== userId.toString(),
    );

    await group.save();

    res.json({
      success: true,
      message: "Left group successfully",
    });
  } catch (err) {
    console.error("Leave group error:", err);
    res.status(500).json({ message: "Failed to leave group" });
  }
};

export const muteGroup = async (req, res) => {
  try {
    const userId = req.user._id;
    const { conversationId } = req.params;

    // Verify conversation exists and user is participant
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    if (!conversation.participants.map(String).includes(userId.toString())) {
      return res
        .status(403)
        .json({ message: "Not a participant in this conversation" });
    }

    // Add to mutedConversations if not already muted
    await User.findByIdAndUpdate(
      userId,
      { $addToSet: { mutedConversations: conversationId } },
      { new: true },
    );

    res.json({
      success: true,
      message: "Conversation muted",
    });
  } catch (err) {
    console.error("Mute group error:", err);
    res.status(500).json({ message: "Failed to mute conversation" });
  }
};

export const unmuteGroup = async (req, res) => {
  try {
    const userId = req.user._id;
    const { conversationId } = req.params;

    await User.findByIdAndUpdate(
      userId,
      { $pull: { mutedConversations: conversationId } },
      { new: true },
    );

    res.json({
      success: true,
      message: "Conversation unmuted",
    });
  } catch (err) {
    console.error("Unmute group error:", err);
    res.status(500).json({ message: "Failed to unmute conversation" });
  }
};

export const getMutedConversations = async (req, res) => {
  try {
    const userId = req.user._id;

    const user = await User.findById(userId)
      .select("mutedConversations")
      .lean();

    res.json({
      success: true,
      mutedConversations: user?.mutedConversations || [],
    });
  } catch (err) {
    console.error("Get muted conversations error:", err);
    res.status(500).json({ message: "Failed to get muted conversations" });
  }
};

export const deleteConversation = async (req, res) => {
  try {
    const userId = req.user._id;
    const { conversationId } = req.params;

    const conversation = await Conversation.findById(conversationId);

    if (!conversation) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    // Check if user is participant
    if (!conversation.participants.map(String).includes(userId.toString())) {
      return res
        .status(403)
        .json({ message: "Not a participant in this conversation" });
    }

    // For groups: only creator can delete
    if (conversation.isGroup) {
      if (conversation.createdBy.toString() !== userId.toString()) {
        return res.status(403).json({
          message: "Only group creator can delete group",
        });
      }
      await Conversation.findByIdAndDelete(conversationId);
    } else {
      // For 1-1 conversations: just remove user from participants
      conversation.participants = conversation.participants.filter(
        (id) => id.toString() !== userId.toString(),
      );

      // If no participants left, delete conversation
      if (conversation.participants.length === 0) {
        await Conversation.findByIdAndDelete(conversationId);
      } else {
        await conversation.save();
      }
    }

    res.json({
      success: true,
      message: "Conversation deleted successfully",
    });
  } catch (err) {
    console.error("Delete conversation error:", err);
    res.status(500).json({ message: "Failed to delete conversation" });
  }
};
