import express from "express";
import { protect, optionalAuth } from "../middleware/auth.js";
import { uploadMedia } from "../middleware/multerMiddleware.js";
import {
  uploadReel,
  getReels,
  getFollowingReels,
  likeReel,
  unlikeReel,
  shareReel,
  saveReel,
  unsaveReel,
  deleteReel,
} from "../controllers/reelController.js";

const router = express.Router();

router.post("/", protect, uploadMedia.single("media"), uploadReel);
router.get("/", optionalAuth, getReels);
router.get("/following", protect, getFollowingReels);

router.post("/:reelId/like", protect, likeReel);
router.post("/:reelId/unlike", protect, unlikeReel);
router.post("/:reelId/share", protect, shareReel);
router.post("/:reelId/save", protect, saveReel);
router.post("/:reelId/unsave", protect, unsaveReel);
router.delete("/:reelId", protect, deleteReel);

export default router;
