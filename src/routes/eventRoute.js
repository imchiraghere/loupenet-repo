import express from "express";
import {
  createEvent,
  getAllEvents,
  getEventDetails,
  updateEvent,
  deleteEvent,
} from "../controllers/eventController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

/**
 * Get all events (previous, today, upcoming) for logged-in user
 */
router.get("/get-all-events", protect, getAllEvents);

/**
 * Get event details by ID
 */
router.get("/:eventId", protect, getEventDetails);

/**
 * Event CRUD
 */

// Create event (with members)
router.post("/create-event", protect, createEvent);

// Update event (update fields, add members, remove member)
router.put("/update-event/:eventId", protect, updateEvent);

// Delete event (only creator)
router.delete("/:eventId", protect, deleteEvent);

export default router;