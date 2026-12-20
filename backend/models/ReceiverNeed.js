import mongoose from 'mongoose';
import { FOOD_CATEGORIES } from './Food.js';

export const NEED_URGENCIES = ['Normal', 'Urgent', 'Emergency'];
export const NEED_STATUSES = [
  'PendingApproval',
  'Open',
  'Rejected',
  'Fulfilled',
  'Cancelled',
];

const receiverNeedSchema = new mongoose.Schema(
  {
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Receiver reference is required'],
    },
    title: {
      type: String,
      required: [true, 'Request title is required'],
      trim: true,
      maxlength: [150, 'Title cannot exceed 150 characters'],
    },
    category: {
      type: String,
      required: [true, 'Food category is required'],
      enum: {
        values: FOOD_CATEGORIES,
        message: 'Invalid food category',
      },
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1'],
    },
    peopleCount: {
      type: Number,
      min: [1, 'People count must be at least 1'],
      default: 1,
    },
    unit: {
      type: String,
      trim: true,
      maxlength: [30, 'Unit cannot exceed 30 characters'],
      default: 'servings',
    },
    urgency: {
      type: String,
      enum: {
        values: NEED_URGENCIES,
        message: 'Invalid urgency level',
      },
      default: 'Normal',
    },
    neededBy: {
      type: Date,
      required: [true, 'Needed by date/time is required'],
    },
    location: {
      type: String,
      required: [true, 'Delivery or pickup location is required'],
      trim: true,
      maxlength: [200, 'Location cannot exceed 200 characters'],
    },
    coordinates: {
      latitude: { type: Number, default: null },
      longitude: { type: Number, default: null },
    },
    contactPhone: {
      type: String,
      trim: true,
      maxlength: [30, 'Contact phone cannot exceed 30 characters'],
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes cannot exceed 500 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: NEED_STATUSES,
        message: 'Invalid request status',
      },
      default: 'PendingApproval',
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    reviewNote: {
      type: String,
      trim: true,
      maxlength: [500, 'Review note cannot exceed 500 characters'],
      default: '',
    },
    fulfilledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    fulfilledAt: {
      type: Date,
      default: null,
    },
    donationNote: {
      type: String,
      trim: true,
      maxlength: [500, 'Donation note cannot exceed 500 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

receiverNeedSchema.index({ status: 1, createdAt: -1 });
receiverNeedSchema.index({ receiver: 1, createdAt: -1 });

receiverNeedSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.__v;
    return ret;
  },
});

const ReceiverNeed = mongoose.model('ReceiverNeed', receiverNeedSchema);
export default ReceiverNeed;
