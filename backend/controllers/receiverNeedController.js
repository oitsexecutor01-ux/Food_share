import ReceiverNeed from '../models/ReceiverNeed.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';

const populateNeed = (query) =>
  query
    .populate('receiver', 'name organization phone location email avatarUrl')
    .populate('fulfilledBy', 'name organization role phone email')
    .populate('reviewedBy', 'name email');

// @desc    Create a direct food need request (Receiver only)
// @route   POST /api/receiver-needs
// @access  Private (Receiver)
export const createReceiverNeed = async (req, res, next) => {
  try {
    const {
      title,
      category,
      quantity,
      peopleCount,
      unit,
      urgency,
      neededBy,
      location,
      latitude,
      longitude,
      contactPhone,
      notes,
    } = req.body;

    const parsedLat =
      latitude !== undefined && latitude !== null && latitude !== ''
        ? Number(latitude)
        : null;
    const parsedLng =
      longitude !== undefined && longitude !== null && longitude !== ''
        ? Number(longitude)
        : null;

    const need = await ReceiverNeed.create({
      receiver: req.user._id,
      title,
      category,
      quantity: Number(quantity),
      peopleCount: Number(peopleCount) || Number(quantity) || 1,
      unit: unit || 'servings',
      urgency: urgency || 'Normal',
      neededBy: new Date(neededBy),
      location,
      coordinates: {
        latitude: Number.isFinite(parsedLat) ? parsedLat : null,
        longitude: Number.isFinite(parsedLng) ? parsedLng : null,
      },
      contactPhone: contactPhone || req.user.phone || '',
      notes: notes || '',
      status: 'PendingApproval',
    });

    // Notify Admins about the new pending receiver request
    const admins = await User.find({ role: 'Admin', isActive: { $ne: false } }).select('_id');
    if (admins.length > 0) {
      const receiverLabel = req.user.organization || req.user.name || 'A receiver';
      await Notification.insertMany(
        admins.map((admin) => ({
          recipient: admin._id,
          type: 'request_received',
          title: 'New Receiver Request Pending Approval',
          message: `${receiverLabel} requested food for ${need.peopleCount} people at ${need.location}. Please review in Admin Dashboard.`,
        }))
      );
    }

    const populated = await populateNeed(ReceiverNeed.findById(need._id));

    return res.status(201).json({
      success: true,
      message:
        'Food request submitted! Waiting for Admin approval before notifying all donors.',
      need: populated,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get receiver food need requests (own for Receiver, all for Donor/Admin)
// @route   GET /api/receiver-needs
// @access  Private
export const getReceiverNeeds = async (req, res, next) => {
  try {
    const filter = {};
    const scope = req.query.scope;
    if (scope === 'mine' || (!scope && req.user.role === 'Receiver')) {
      filter.receiver = req.user._id;
    } else if (req.user.role === 'Admin') {
      if (req.query.status && req.query.status !== 'All') {
        filter.status = req.query.status;
      }
    } else {
      // Donors only see Admin-approved (Open or Fulfilled) requests
      filter.status =
        req.query.status && ['Open', 'Fulfilled'].includes(req.query.status)
          ? req.query.status
          : { $in: ['Open', 'Fulfilled'] };
    }

    const needs = await populateNeed(
      ReceiverNeed.find(filter).sort({ status: -1, createdAt: -1 })
    );

    const statusOrder = {
      PendingApproval: 0,
      Open: 1,
      Fulfilled: 2,
      Rejected: 3,
      Cancelled: 4,
    };
    needs.sort((a, b) => {
      const diff = (statusOrder[a.status] ?? 9) - (statusOrder[b.status] ?? 9);
      if (diff !== 0) return diff;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    return res.status(200).json({
      success: true,
      count: needs.length,
      needs,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Admin approves or rejects a receiver request; approval notifies all donors
// @route   PATCH /api/receiver-needs/:id/review
// @access  Private (Admin)
export const reviewReceiverNeed = async (req, res, next) => {
  try {
    const { decision, reviewNote } = req.body;
    const need = await ReceiverNeed.findById(req.params.id).populate(
      'receiver',
      'name organization'
    );

    if (!need) {
      return res.status(404).json({
        success: false,
        message: 'Receiver request not found.',
      });
    }

    if (need.status !== 'PendingApproval') {
      return res.status(400).json({
        success: false,
        message: `This request has already been processed (${need.status}).`,
      });
    }

    const note = (reviewNote || '').trim();
    need.reviewedBy = req.user._id;
    need.reviewedAt = new Date();
    need.reviewNote = note;

    if (decision === 'Approved') {
      need.status = 'Open';
      await need.save();

      const receiverLabel =
        need.receiver?.organization || need.receiver?.name || 'A community receiver';

      // Notify all active donors (and dual-mode users) about the approved food request
      const donors = await User.find({
        _id: { $ne: need.receiver?._id || need.receiver },
        role: { $in: ['Donor', 'Receiver'] },
        isActive: { $ne: false },
      }).select('_id');

      if (donors.length > 0) {
        await Notification.insertMany(
          donors.map((donor) => ({
            recipient: donor._id,
            type: 'request_received',
            title: 'Approved Food Request Needed!',
            message: `${receiverLabel} needs food for ${need.peopleCount} people (${need.quantity} ${need.unit}) at ${need.location}.`,
          }))
        );
      }

      // Notify the receiver that Admin approved their request
      await Notification.create({
        recipient: need.receiver?._id || need.receiver,
        type: 'request_accepted',
        title: 'Food Request Approved by Admin!',
        message: `Your request "${need.title}" for ${need.peopleCount} people has been approved. All donors have been notified.`,
      });
    } else {
      need.status = 'Rejected';
      await need.save();

      await Notification.create({
        recipient: need.receiver?._id || need.receiver,
        type: 'request_rejected',
        title: 'Food Request Not Approved',
        message: `Your request "${need.title}" was not approved by Admin.${
          note ? ` Reason: ${note}` : ''
        }`,
      });
    }

    const populated = await populateNeed(ReceiverNeed.findById(need._id));

    return res.status(200).json({
      success: true,
      message:
        decision === 'Approved'
          ? 'Request approved! All donors have been notified.'
          : 'Request rejected and receiver notified.',
      need: populated,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Donate directly to a receiver's food request (Donor or Admin)
// @route   PATCH /api/receiver-needs/:id/donate
// @access  Private (Donor, Admin)
export const donateToReceiverNeed = async (req, res, next) => {
  try {
    const need = await ReceiverNeed.findById(req.params.id);
    if (!need) {
      return res.status(404).json({
        success: false,
        message: 'Receiver request not found.',
      });
    }

    if (need.status !== 'Open') {
      return res.status(400).json({
        success: false,
        message: `This request is already ${need.status.toLowerCase()}.`,
      });
    }

    if (need.receiver.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot donate to your own food request.',
      });
    }

    const donationNote = (req.body?.donationNote || '').trim();
    need.status = 'Fulfilled';
    need.fulfilledBy = req.user._id;
    need.fulfilledAt = new Date();
    need.donationNote = donationNote;
    await need.save();

    const donorLabel = req.user.organization || req.user.name || 'A donor';
    await Notification.create({
      recipient: need.receiver,
      type: 'request_accepted',
      title: 'Direct Donation Confirmed!',
      message: `${donorLabel} (${req.user.role}) is donating ${need.quantity} ${need.unit} for "${need.title}".${
        donationNote ? ` Note: ${donationNote}` : ''
      }`,
    });

    const populated = await populateNeed(ReceiverNeed.findById(need._id));

    return res.status(200).json({
      success: true,
      message: 'Direct donation confirmed! The receiver has been notified.',
      need: populated,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Cancel an open receiver food request (Owner Receiver or Admin)
// @route   PATCH /api/receiver-needs/:id/cancel
// @access  Private (Receiver, Admin)
export const cancelReceiverNeed = async (req, res, next) => {
  try {
    const need = await ReceiverNeed.findById(req.params.id);
    if (!need) {
      return res.status(404).json({
        success: false,
        message: 'Receiver request not found.',
      });
    }

    const isOwner = String(need.receiver) === String(req.user._id);
    if (!isOwner && req.user.role !== 'Admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to cancel this request.',
      });
    }

    if (!['PendingApproval', 'Open'].includes(need.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel a request that is ${need.status.toLowerCase()}.`,
      });
    }

    need.status = 'Cancelled';
    await need.save();

    const populated = await populateNeed(ReceiverNeed.findById(need._id));

    return res.status(200).json({
      success: true,
      message: 'Request cancelled.',
      need: populated,
    });
  } catch (error) {
    return next(error);
  }
};
