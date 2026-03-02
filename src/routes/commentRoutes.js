import express from 'express';
import { protect } from '../middleware/auth.js';
import { commentLimiter } from '../middleware/rateLimiter.js';
import {
  addComment,
  getComments,
  updateComment,
  deleteComment,
  likeComment,
  unlikeComment,
} from '../controllers/commentController.js';

const router = express.Router({ mergeParams: true });

router.post('/', protect, commentLimiter, addComment);
router.get('/', getComments);

router.put('/:commentId', protect, updateComment);
router.delete('/:commentId', protect, deleteComment);

router.post('/:commentId/like', protect, likeComment);
router.post('/:commentId/unlike', protect, unlikeComment);

export default router;
