import express from "express";
import { protect } from "../middleware/auth.js";
import {
  getUserConversations,
  getMessages,
  sendMessage,
  createConversation,
} from "../controllers/chatController.js";

const router = express.Router();

router.get("/get-user-conversations", protect, getUserConversations);
router.post("/create", protect, createConversation);
router.get("/:conversationId/messages", protect, getMessages);
router.post("/:conversationId/messages", protect, sendMessage);

export default router;