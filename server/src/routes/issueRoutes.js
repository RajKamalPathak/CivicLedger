import { Router } from 'express';
import {
  checkNearbyIssues,
  createIssue,
  listIssues,
  getIssueById,
  toggleUpvote,
  updateIssueStatus,
  deleteIssue,
} from '../controllers/issueController.js';
import { addComment } from '../controllers/commentController.js';
import { protect, optionalAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/requireRole.js';
import { uploadSinglePhoto } from '../middleware/upload.js';
import { validateObjectId } from '../middleware/validate.js';

const router = Router();

// Public / Semi-public read + proximity preview
router.post('/check-nearby', optionalAuth, checkNearbyIssues);
router.get('/', optionalAuth, listIssues);
router.get('/:id', validateObjectId('id'), optionalAuth, getIssueById);

// Protected reporter & admin actions
router.post('/', protect, uploadSinglePhoto('beforePhoto'), createIssue);
router.post('/:id/upvote', protect, validateObjectId('id'), toggleUpvote);
router.post('/:id/comments', protect, validateObjectId('id'), addComment);
router.delete('/:id', protect, validateObjectId('id'), deleteIssue);

// Admin-only status workflow & resolution proof enforcement
router.patch(
  '/:id/status',
  protect,
  requireRole('admin'),
  validateObjectId('id'),
  uploadSinglePhoto('afterPhoto'),
  updateIssueStatus
);

export default router;
