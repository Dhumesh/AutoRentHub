// controllers/bookingController.js
const Booking = require('../models/Booking');
const Vehicle = require('../models/Vehicle');
const User = require('../models/User');
const Payment = require('../models/Payment');
const stripe = require('../config/stripe'); // Keep stripe import for potential future use or admin refund
const { sendEmail, emailTemplates } = require('../utils/sendEmail');
const { checkBookingOverlap, calculateDuration } = require('../utils/validators');
const { paginate } = require('../utils/helpers');

// @desc    Create booking
// @route   POST /api/bookings
// @access  Private
const createBooking = async (req, res) => {
  // ... (Your existing createBooking function is unchanged)
  try {
    const {
      vehicleId,
      startDate,
      endDate,
      pickupLocation,
      returnLocation,
      rentalType,
      notes
    } = req.body;
    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) {
      return res.status(404).json({ success: false, message: 'Vehicle not found' });
    }
    if (vehicle.vehicleStatus !== 'available') {
      return res.status(400).json({ success: false, message: 'Vehicle is not available' });
    }
    const hasConflict = await checkBookingOverlap(vehicleId, startDate, endDate);
    if (hasConflict) {
      return res.status(400).json({ success: false, message: 'Vehicle is already booked for this period' });
    }
    const duration = calculateDuration(startDate, endDate, rentalType);
    const rate = rentalType === 'hourly' ? vehicle.pricePerHour : vehicle.pricePerDay;
    const totalAmount = duration * rate;
    const booking = await Booking.create({
      userId: req.user.id,
      vehicleId,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      pickupLocation,
      returnLocation,
      rentalType,
      totalAmount,
      notes
    });
    await booking.populate(['userId', 'vehicleId']);
    await Vehicle.findByIdAndUpdate(vehicleId, { vehicleStatus: 'booked' });
    try {
      await sendEmail({
        email: req.user.email,
        subject: 'Booking Confirmation - Auto Rent Hub',
        html: emailTemplates.bookingConfirmation(booking, req.user, vehicle)
      });
    } catch (emailError) {
      console.error('Booking confirmation email failed:', emailError);
    }
    res.status(201).json({ success: true, message: 'Booking created successfully', data: { booking } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get user bookings
// @route   GET /api/bookings
// @access  Private
const getUserBookings = async (req, res) => {
  // ... (Your existing getUserBookings function is unchanged)
  try {
    const { page = 1, limit = 10, status } = req.query;
    let query = { userId: req.user.id };
    if (status && status !== 'all') {
      query.bookingStatus = status;
    }
    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      populate: 'vehicleId',
      sort: { createdAt: -1 }
    };
    const result = await paginate(Booking, query, options);
    res.json({ success: true, data: result.data, pagination: result.pagination });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single booking
// @route   GET /api/bookings/:id
// @access  Private
const getBooking = async (req, res) => {
  // ... (Your existing getBooking function is unchanged)
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('userId', 'name email phoneNumber')
      .populate('vehicleId');
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }
    if (booking.userId._id.toString() !== req.user.id && !['admin', 'staff'].includes(req.user.userType)) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    res.json({ success: true, data: { booking } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update booking
// @route   PUT /api/bookings/:id
// @access  Private
const updateBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id).populate('userId', 'name email'); // Populate user for email

    if (!booking) { /* ... error handling ... */ }
    if (booking.userId._id.toString() !== req.user.id) { /* ... error handling ... */ }

    // Only allow updates for confirmed bookings in this flow
    if (booking.bookingStatus !== 'confirmed') {
      return res.status(400).json({ success: false, message: 'Only confirmed bookings can be updated.' });
    }

    const { startDate, endDate, pickupLocation, returnLocation, notes } = req.body;
    const oldTotalAmount = booking.totalAmount; // Store the original total

    // If dates are being changed, recalculate total amount
    if (startDate && endDate) {
      const newStartDate = new Date(startDate);
      const newEndDate = new Date(endDate);
      
      const hasConflict = await checkBookingOverlap(booking.vehicleId, newStartDate, newEndDate, booking._id);
      if (hasConflict) {
        return res.status(400).json({ success: false, message: 'Vehicle is already booked for this period' });
      }

      const vehicle = await Vehicle.findById(booking.vehicleId);
      const duration = calculateDuration(newStartDate, newEndDate, booking.rentalType);
      const rate = booking.rentalType === 'hourly' ? vehicle.pricePerHour : vehicle.pricePerDay;
      const newTotalAmount = duration * rate;

      // Update booking object
      booking.startDate = newStartDate;
      booking.endDate = newEndDate;
      booking.totalAmount = newTotalAmount;
      booking.pickupLocation = pickupLocation;
      booking.returnLocation = returnLocation;
      booking.notes = notes;

      // If price has changed, set status to pending and notify admin
      if (newTotalAmount !== oldTotalAmount) {
        booking.bookingStatus = 'pending'; // Requires admin confirmation
        
        try {
          if (process.env.ADMIN_EMAIL) {
            await sendEmail({
              email: process.env.ADMIN_EMAIL,
              subject: `[Action Required] Booking Update for ${booking.bookingId}`,
              html: emailTemplates.adminBookingUpdateNotification(booking, oldTotalAmount, newTotalAmount)
            });
          }
        } catch (emailError) {
          console.error("Failed to send admin booking update email:", emailError);
        }
      }
      
      await booking.save();
      
      res.json({
        success: true,
        message: 'Booking update request submitted successfully. An admin will contact you for payment adjustments.',
        data: { booking }
      });

    } else {
       // Handle updates that don't involve date changes (e.g., just notes or location)
       // ...
       res.status(400).json({ success: false, message: 'Please provide new start and end dates.' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Cancel booking (for non-paid bookings)
// @route   PUT /api/bookings/:id/cancel
// @access  Private
const cancelBooking = async (req, res) => {
  // ... (Your existing cancelBooking function is unchanged)
  try {
    const { cancellationReason } = req.body;
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }
    if (booking.userId.toString() !== req.user.id && !['admin', 'staff'].includes(req.user.userType)) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    if (booking.bookingStatus === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Booking is already cancelled' });
    }
    if (booking.bookingStatus === 'completed') {
      return res.status(400).json({ success: false, message: 'Cannot cancel completed booking' });
    }
     // Prevent cancelling paid bookings through this route
    if (['confirmed', 'active'].includes(booking.bookingStatus)) {
        return res.status(400).json({ success: false, message: 'Paid bookings must be cancelled via the refund request process.' });
    }
    booking.bookingStatus = 'cancelled';
    booking.cancellationReason = cancellationReason || 'Cancelled by user';
    await booking.save();
    await Vehicle.findByIdAndUpdate(booking.vehicleId, { vehicleStatus: 'available' });
    res.json({ success: true, message: 'Booking cancelled successfully', data: { booking } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// --- ✅ RENAMED & MODIFIED: Request Cancellation for Paid Bookings ---
// @desc    Request cancellation for a confirmed/active booking
// @route   PUT /api/bookings/:id/request-cancellation
// @access  Private
const requestCancellation = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('userId', 'name email')
      .populate('vehicleId', 'brand model'); // Keep populates for email

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }
    if (booking.userId._id.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized to request cancellation for this booking' });
    }

    // Allow requests only for confirmed or active bookings
    if (!['confirmed', 'active'].includes(booking.bookingStatus)) {
      return res.status(400).json({ success: false, message: `Cancellation cannot be requested. Status is: ${booking.bookingStatus}` });
    }

    // Update booking status to 'cancellation-requested'
    booking.bookingStatus = 'cancellation-requested';
    // Optionally store the reason if provided by the user (requires frontend change)
    // booking.cancellationReason = req.body.reason || 'Requested by user';
    await booking.save();

    // Send notification ONLY to the admin
    try {
      if (process.env.ADMIN_EMAIL) {
        await sendEmail({
          email: process.env.ADMIN_EMAIL,
          subject: `[Action Required] Booking Cancellation Request - ${booking.bookingId}`,
          html: emailTemplates.adminCancellationRequest(booking, booking.userId)
        });
      }
    } catch (emailError) {
      console.error('Failed to send admin cancellation request email:', emailError);
      // Log error but don't fail the request
    }

    res.status(200).json({ success: true, message: 'Cancellation requested. An admin will process your refund shortly.' });

  } catch (error) {
    console.error('Cancellation Request Error:', error);
    res.status(500).json({ success: false, message: 'Server error during cancellation request.' });
  }
};


// @desc    Get all bookings (Admin/Staff)
// @route   GET /api/bookings/all
// @access  Private (Admin/Staff)
const getAllBookings = async (req, res) => {
  // ... (Your existing getAllBookings function is unchanged)
  try {
    const { page = 1, limit = 10, status, vehicleType, startDate, endDate } = req.query;
    let query = {};
    if (status && status !== 'all') {
      query.bookingStatus = status;
    }
    if (startDate && endDate) {
      query.startDate = {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      };
    }
    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      populate: [
        { path: 'userId', select: 'name email phoneNumber' },
        { path: 'vehicleId' }
      ],
      sort: { createdAt: -1 }
    };
    const result = await paginate(Booking, query, options);
    res.json({ success: true, data: result.data, pagination: result.pagination });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update booking status (Admin/Staff)
// @route   PUT /api/bookings/:id/status
// @access  Private (Admin/Staff)
const updateBookingStatus = async (req, res) => {
  // ... (Your existing updateBookingStatus function is unchanged)
  try {
    const { status, staffNotes } = req.body;
    const booking = await Booking.findByIdAndUpdate(
      req.params.id,
      { 
        bookingStatus: status,
        staffNotes,
        ...(status === 'active' && { actualStartTime: new Date() }),
        ...(status === 'completed' && { actualEndTime: new Date() })
      },
      { new: true, runValidators: true }
    ).populate(['userId', 'vehicleId']);
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }
    let vehicleStatus = 'available';
    if (status === 'active') {
      vehicleStatus = 'booked';
    } else if (status === 'completed' || status === 'cancelled') {
      vehicleStatus = 'available';
    }
    await Vehicle.findByIdAndUpdate(booking.vehicleId, { vehicleStatus });
    res.json({ success: true, message: 'Booking status updated successfully', data: { booking } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ✅ ADD THIS NEW FUNCTION
// @desc    Update a booking and process an additional payment
// @route   PUT /api/bookings/update-and-pay
// @access  Private
const updateAndPay = async (req, res) => {
  try {
    const { bookingId, startDate, endDate, pickupLocation, returnLocation, notes, paymentMethodId } = req.body;

    const booking = await Booking.findById(bookingId);
    if (!booking || booking.userId.toString() !== req.user.id) {
      return res.status(404).json({ success: false, message: 'Booking not found or access denied.' });
    }

    const oldTotalAmount = booking.totalAmount;
    
    // Recalculate price on the server to ensure security
    const vehicle = await Vehicle.findById(booking.vehicleId);
    const duration = calculateDuration(new Date(startDate), new Date(endDate), booking.rentalType);
    const rate = booking.rentalType === 'hourly' ? vehicle.pricePerHour : vehicle.pricePerDay;
    const newTotalAmount = duration * rate;

    const difference = newTotalAmount - oldTotalAmount;

    if (difference <= 0) {
      return res.status(400).json({ success: false, message: 'No additional payment required. Use the standard update route.' });
    }
    
    // Process the additional payment with Stripe
    const paymentIntent = await stripe.paymentIntents.create({
        amount: Math.round(difference * 100), // Charge only the difference
        currency: 'usd',
        payment_method: paymentMethodId,
        confirm: true,
        automatic_payment_methods: { enabled: true, allow_redirects: 'never' },
        description: `Additional charge for updating Booking ID: ${booking.bookingId}`
    });

    // Create a new payment record for this additional charge
    await Payment.create({
        paymentId: `PAY_ADJ_${Date.now()}`,
        bookingId: booking._id,
        userId: req.user.id,
        amount: difference,
        paymentStatus: 'completed',
        // ... fill in other payment details
    });

    // Update the booking with new details
    booking.startDate = new Date(startDate);
    booking.endDate = new Date(endDate);
    booking.totalAmount = newTotalAmount; // Update to the new total
    booking.pickupLocation = pickupLocation;
    booking.returnLocation = returnLocation;
    booking.notes = notes;
    booking.bookingStatus = 'confirmed'; // Set it back to confirmed
    await booking.save();
    
    res.json({ success: true, message: 'Booking updated and payment successful!' });

  } catch (error) {
    console.error("Update and Pay Error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};



// --- ✅ UPDATE EXPORTS ---
module.exports = {
  createBooking,
  getUserBookings,
  getBooking,
  updateBooking,
  cancelBooking,
  requestCancellation, // Use the new function name
  getAllBookings,
  updateAndPay,
  updateBookingStatus
};