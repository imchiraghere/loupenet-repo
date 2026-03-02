import express from "express";
import {
  getAllQueries,
  submitQuery,
  deleteQuery,
} from "../controllers/websiteController.js";
import { verifyAdmin } from "../middleware/auth.js";
const router = express.Router();

router.post("/submit", submitQuery);
router.get("/getAllQuery", verifyAdmin, getAllQueries);
router.patch("/delete/:id", deleteQuery);

export default router;
