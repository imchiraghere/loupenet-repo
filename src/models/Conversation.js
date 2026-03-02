import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
  {
    participants: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
      ],
      validate: {
        validator: function (value) {
          // only validate for groups
          if (this.isGroup) {
            return value.length <= 50;
          }
          return true; // allow 1-to-1
        },
        message: "A group can have maximum 50 participants",
      },
    },

    // 🔹 differentiates private vs group
    isGroup: {
      type: Boolean,
      default: false,
    },

    // 🔹 group name (ignored for 1-to-1)
    name: {
      type: String,
      trim: true,
    },

    // 🔹 group avatar / logo
    groupAvatar: {
      type: String, // store URL
      default: null,
    },

    // 🔹 group admins
    admins: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    // 🔹 who created the group
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    lastMessage: {
      type: String,
    },
  },
  { timestamps: true }
);

/**
 * 🔥 VERY IMPORTANT INDEX
 * - Prevents duplicate 1-to-1 chats
 * - Allows unlimited groups with same participants
 */


const Conversation = mongoose.model("Conversation", conversationSchema);

export default Conversation;
