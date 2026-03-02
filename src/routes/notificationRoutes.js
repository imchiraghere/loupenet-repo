import express from "express";
import { protect } from "../middleware/auth.js";
import {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  getUnreadCount,
  TestNotfication,
} from "../controllers/notificationController.js";

const router = express.Router();

router.get("/test", TestNotfication);
router.get("/", protect, getNotifications);
router.get("/unread-count", protect, getUnreadCount);
router.put("/:notificationId/read", protect, markAsRead);
router.put("/mark-all-read", protect, markAllAsRead);
router.delete("/:notificationId", protect, deleteNotification);

export default router;
