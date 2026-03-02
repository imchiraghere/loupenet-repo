import express from 'express';
import { protect } from '../middleware/auth.js';
import {
  getFollowingFeed,
  getRecommendedFeed,
  getExploreFeed,
  getTrendingHashtags,
  searchHashtag,
  getLatestFeedTimestamp
} from '../controllers/feedController.js';

const router = express.Router();

router.get('/following', protect, getFollowingFeed);
router.get('/recommended', protect, getRecommendedFeed);
router.get('/explore', getExploreFeed);
router.get('/trending-hashtags', getTrendingHashtags);
router.get('/search-hashtag', searchHashtag);
router.get("/feed/latest", protect, getLatestFeedTimestamp);

export default router;
