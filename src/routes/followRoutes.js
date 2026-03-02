import express from "express";
import { protect } from "../middleware/auth.js";
import {
  followUser,
  unfollowUser,
  removeFollower,
  getFollowers,
  getFollowing,
  blockUser,
  unblockUser,
  getBlockList,
  muteUser,
  unmuteUser,
  getMuteList,
} from "../controllers/followController.js";

const router = express.Router();

router.post("/:userId/follow", protect, followUser);
router.post("/:userId/unfollow", protect, unfollowUser);
router.post("/:userId/remove-follower", protect, removeFollower);
router.post("/:userId/block", protect, blockUser);
router.post("/:userId/unblock", protect, unblockUser);
router.post("/:userId/mute", protect, muteUser);
router.delete("/:userId/mute", protect, unmuteUser);

router.get("/followers/:userId", getFollowers);
router.get("/following/:userId", getFollowing);
router.get("/block-list", protect, getBlockList);
router.get("/mute-list", protect, getMuteList);

export default router;
