const Complaint = require('../models/Complaint');

// Create a new complaint (user)
exports.createComplaint = async (req, res, next) => {
  try {
    const { bookingId, subject, message } = req.body;

    if (!bookingId || !subject || !message) {
      return res.status(400).json({ success: false, message: 'bookingId, subject and message are required' });
    }

    const complaint = await Complaint.create({
      user: req.user._id,
      booking: bookingId,
      subject,
      message
    });

    res.status(201).json({ success: true, data: complaint });
  } catch (error) {
    next(error);
  }
};

// Get current user's complaints
exports.getMyComplaints = async (req, res, next) => {
  try {
    const complaints = await Complaint.find({ user: req.user._id })
      .populate('booking')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: complaints });
  } catch (error) {
    next(error);
  }
};

// Admin: get all complaints with filters
exports.getAllComplaints = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status && status !== 'all') filter.status = status;

    const complaints = await Complaint.find(filter)
      .populate('user', 'name email')
      .populate('booking')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: complaints });
  } catch (error) {
    next(error);
  }
};

// User: update own complaint
exports.updateComplaint = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { subject, message } = req.body;

    // Find complaint and verify ownership
    const complaint = await Complaint.findById(id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    // Check if user owns the complaint
    if (complaint.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to update this complaint' });
    }

    // Only allow updates if complaint is still open
    if (complaint.status !== 'open') {
      return res.status(400).json({ 
        success: false, 
        message: 'Cannot update complaint that is no longer open' 
      });
    }

    // Update fields
    if (subject) complaint.subject = subject;
    if (message) complaint.message = message;

    await complaint.save();

    res.json({ success: true, data: complaint });
  } catch (error) {
    next(error);
  }
};

// User: delete own complaint
exports.deleteComplaint = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Find complaint and verify ownership
    const complaint = await Complaint.findById(id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    // Check if user owns the complaint
    if (complaint.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this complaint' });
    }

    await complaint.deleteOne();

    res.json({ success: true, message: 'Complaint deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// Admin: respond/update status
exports.respondToComplaint = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, adminResponse } = req.body;

    const update = {};
    if (status) update.status = status;
    if (typeof adminResponse === 'string') {
      update.adminResponse = adminResponse;
      update.respondedAt = new Date();
    }

    const complaint = await Complaint.findByIdAndUpdate(id, update, { new: true });
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }
    res.json({ success: true, data: complaint });
  } catch (error) {
    next(error);
  }
};

// Admin: delete any complaint
exports.adminDeleteComplaint = async (req, res, next) => {
  try {
    const { id } = req.params;

    const complaint = await Complaint.findById(id);
    if (!complaint) {
      return res.status(404).json({ success: false, message: 'Complaint not found' });
    }

    await complaint.deleteOne();

    res.json({ success: true, message: 'Complaint deleted successfully' });
  } catch (error) {
    next(error);
  }
};


