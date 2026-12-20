import express from 'express';
import { body, param } from 'express-validator';
import {
  cancelReceiverNeed,
  createReceiverNeed,
  donateToReceiverNeed,
  getReceiverNeeds,
  reviewReceiverNeed,
} from '../controllers/receiverNeedController.js';
import { FOOD_CATEGORIES } from '../models/Food.js';
import { NEED_URGENCIES } from '../models/ReceiverNeed.js';
import {
  authorize,
  protect,
  validateRequest,
} from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getReceiverNeeds);

router.post(
  '/',
  protect,
  authorize('Donor', 'Receiver'),
  [
    body('title').trim().notEmpty().withMessage('Request title is required.'),
    body('category')
      .isIn(FOOD_CATEGORIES)
      .withMessage('Please select a valid food category.'),
    body('quantity')
      .isFloat({ min: 1 })
      .withMessage('Quantity must be at least 1.'),
    body('peopleCount')
      .optional()
      .isInt({ min: 1 })
      .withMessage('People count must be at least 1.'),
    body('neededBy')
      .isISO8601()
      .withMessage('Please provide a valid needed-by date and time.'),
    body('location')
      .trim()
      .notEmpty()
      .withMessage('Delivery or pickup location is required.'),
    body('urgency')
      .optional()
      .isIn(NEED_URGENCIES)
      .withMessage('Invalid urgency level.'),
  ],
  validateRequest,
  createReceiverNeed
);

router.patch(
  '/:id/review',
  protect,
  authorize('Admin'),
  [
    param('id').isMongoId().withMessage('Invalid request ID format.'),
    body('decision')
      .isIn(['Approved', 'Rejected'])
      .withMessage('Decision must be Approved or Rejected.'),
    body('reviewNote')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Review note cannot exceed 500 characters.'),
  ],
  validateRequest,
  reviewReceiverNeed
);

router.patch(
  '/:id/donate',
  protect,
  authorize('Donor', 'Receiver', 'Admin'),
  [
    param('id').isMongoId().withMessage('Invalid request ID format.'),
    body('donationNote')
      .optional()
      .trim()
      .isLength({ max: 500 })
      .withMessage('Donation note cannot exceed 500 characters.'),
  ],
  validateRequest,
  donateToReceiverNeed
);

router.patch(
  '/:id/cancel',
  protect,
  authorize('Donor', 'Receiver', 'Admin'),
  [param('id').isMongoId().withMessage('Invalid request ID format.')],
  validateRequest,
  cancelReceiverNeed
);

export default router;
