import express from 'express';
import { protect, optionalAuth } from '../middleware/auth.js';
import { uploadMedia } from '../utils/multerConfig.js';
import {
  uploadStory,
  getStories,
  getFollowingStories,
  getUserStories,
  viewStory,
  getStoryViewers,
  deleteStory,
  createSharedStory,
  reportStory,
} from '../controllers/storyController.js';

const router = express.Router();

router.post('/', protect, uploadMedia.single('media'), uploadStory);
router.post('/share-post', protect, createSharedStory);
router.get('/', optionalAuth, getStories);
router.get('/following', protect, getFollowingStories);
router.get('/user/:userId', getUserStories);

router.post('/:storyId/view', protect, viewStory);
router.get('/:storyId/viewers', protect, getStoryViewers);
router.delete('/:storyId', protect, deleteStory);
router.post('/report/:storyId', protect, reportStory);

export default router;
