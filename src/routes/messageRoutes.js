import express from "express";
import { protect } from "../middleware/auth.js";
import { getConversationMessages, markAsRead, deleteMessage } from "../controllers/messageController.js";

const router = express.Router();

router.get("/:conversationId", protect, getConversationMessages);
router.put("/read/:conversationId", protect, markAsRead);
router.delete("/:messageId", protect, deleteMessage);

export default router;
