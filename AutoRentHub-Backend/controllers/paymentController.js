// controllers/paymentController.js
const stripe = require('../config/stripe');
const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const Vehicle = require('../models/Vehicle'); // ✅ IMPORT THE VEHICLE MODEL
const { sendEmail, emailTemplates } = require('../utils/sendEmail');
const { paginate } = require('../utils/helpers');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose'); // Import mongoose for aggregation

// @desc    Create payment intent
// @route   POST /api/payments/create-intent
// @access  Private
const createPaymentIntent = async (req, res) => {
  try {
    const { bookingId, amount, currency = 'usd' } = req.body;
    const booking = await Booking.findById(bookingId).populate('userId vehicleId');
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }
    if (booking.userId._id.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: currency.toLowerCase(),
      metadata: {
        bookingId: bookingId.toString(),
        userId: req.user.id.toString(),
        bookingReference: booking.bookingId
      }
    });
    // Removed Payment.create() from here
    res.json({
      success: true,
      data: {
        clientSecret: paymentIntent.client_secret,
      }
    });
  } catch (error) {
    console.error('Payment intent creation error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Confirm payment
// @route   POST /api/payments/confirm
// @access  Private
const confirmPayment = async (req, res) => {
  try {
    const { paymentIntentId } = req.body;
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    if (paymentIntent.status === 'succeeded') {
      let payment = await Payment.findOne({ stripePaymentIntentId: paymentIntentId });
      if (!payment) {
          payment = await Payment.create({
            paymentId: `PAY_${Date.now()}`,
            bookingId: paymentIntent.metadata.bookingId,
            userId: paymentIntent.metadata.userId,
            amount: paymentIntent.amount / 100,
            paymentMethod: 'stripe',
            stripePaymentIntentId: paymentIntent.id,
            transactionReference: paymentIntent.id,
            paymentStatus: 'completed',
            paymentDate: new Date(),
            gatewayResponse: {
                id: paymentIntent.id,
                status: paymentIntent.status,
                amount: paymentIntent.amount,
                currency: paymentIntent.currency
             }
          });
      } else {
         payment = await Payment.findOneAndUpdate(
            { stripePaymentIntentId: paymentIntentId },
            { 
              paymentStatus: 'completed',
              paymentDate: new Date(),
              gatewayResponse: {
                id: paymentIntent.id,
                status: paymentIntent.status,
                amount: paymentIntent.amount,
                currency: paymentIntent.currency
              }
            },
            { new: true }
          );
      }

      await payment.populate('bookingId userId');

      if (!payment) {
        return res.status(404).json({ success: false, message: 'Payment record could not be found or created' });
      }

      await Booking.findByIdAndUpdate(payment.bookingId._id, { bookingStatus: 'confirmed' });
      try {
        await sendEmail({
          email: payment.userId.email,
          subject: 'Payment Confirmation - Auto Rent Hub',
          html: emailTemplates.paymentConfirmation(payment, payment.bookingId)
        });
      } catch (emailError) {
        console.error('Payment confirmation email failed:', emailError);
      }
      res.json({ success: true, message: 'Payment confirmed successfully', data: { payment } });
    } else {
      res.status(400).json({ success: false, message: 'Payment not completed' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Generate and send payment OTP
// @route   POST /api/payments/send-otp/:id
// @access  Private
const sendPaymentOtp = async (req, res) => {
  try {
    const { id: bookingId } = req.params; 
    const booking = await Booking.findById(bookingId).populate('userId', 'email');
    if (!booking || booking.userId._id.toString() !== req.user.id) {
      return res.status(404).json({ success: false, message: 'Booking not found or access denied' });
    }
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const salt = await bcrypt.genSalt(10);
    booking.paymentOtp = await bcrypt.hash(otp, salt);
    booking.paymentOtpExpire = Date.now() + 10 * 60 * 1000;
    await booking.save();
    await sendEmail({
      email: booking.userId.email,
      subject: `Your OTP for Booking ${booking.bookingId}`,
      html: emailTemplates.paymentOtp(otp)
    });
    res.status(200).json({ success: true, message: 'An OTP has been sent to your email.' });
  } catch (error) {
    console.error('Send OTP Error:', error);
    res.status(500).json({ success: false, message: 'Failed to send OTP. ' + error.message });
  }
};

// @desc    Confirm payment with OTP
// @route   POST /api/payments/confirm-with-otp
// @access  Private
const confirmPaymentWithOtp = async (req, res) => {
  try {
    const { paymentIntentId, otp } = req.body;
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    const bookingId = paymentIntent.metadata.bookingId;
    const booking = await Booking.findById(bookingId).select('+paymentOtp +paymentOtpExpire');
    if (!booking || !booking.paymentOtp || !booking.paymentOtpExpire) {
      return res.status(400).json({ success: false, message: 'OTP not requested or booking not found.' });
    }
    if (booking.paymentOtpExpire < Date.now()) {
      return res.status(400).json({ success: false, message: 'OTP has expired. Please try again.' });
    }
    const isMatch = await bcrypt.compare(otp, booking.paymentOtp);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Invalid OTP provided.' });
    }
    if (paymentIntent.status === 'succeeded') {
      const payment = await Payment.create({
        paymentId: `PAY_${Date.now()}`,
        bookingId: bookingId,
        userId: paymentIntent.metadata.userId,
        amount: paymentIntent.amount / 100,
        paymentMethod: 'stripe',
        stripePaymentIntentId: paymentIntent.id,
        transactionReference: paymentIntent.id,
        paymentStatus: 'completed',
        paymentDate: new Date(),
        gatewayResponse: {
          id: paymentIntent.id,
          status: paymentIntent.status,
          amount: paymentIntent.amount,
          currency: paymentIntent.currency
        }
      });
      await Booking.findByIdAndUpdate(payment.bookingId, { bookingStatus: 'confirmed' });
      booking.paymentOtp = undefined;
      booking.paymentOtpExpire = undefined;
      await booking.save();
      const populatedPayment = await payment.populate('bookingId userId');
      await sendEmail({
        email: populatedPayment.userId.email,
        subject: 'Payment Confirmation - Auto Rent Hub',
        html: emailTemplates.paymentConfirmation(populatedPayment, populatedPayment.bookingId)
      });
      res.json({ success: true, message: 'Payment confirmed successfully', data: { payment: populatedPayment } });
    } else {
      res.status(400).json({ success: false, message: 'Payment not completed' });
    }
  } catch (error) {
    console.error('Confirm with OTP Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get payment history
// @route   GET /api/payments/history
// @access  Private
const getPaymentHistory = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    let query = { userId: req.user.id };
    if (status && status !== 'all') {
      query.paymentStatus = status;
    }
    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      populate: {
        path: 'bookingId',
        select: 'bookingId startDate endDate totalAmount vehicleId', // Ensure vehicleId is included
        populate: {
          path: 'vehicleId',
          select: 'brand model vehicleId'
        }
      },
      sort: { createdAt: -1 }
    };
    const result = await paginate(Payment, query, options);
    res.json({
      success: true,
      data: result.data,
      pagination: result.pagination
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// --- ✅ MODIFIED: The processRefund function ---
// @desc    Process refund
// @route   POST /api/payments/:id/refund
// @access  Private (Admin)
const processRefund = async (req, res) => {
  try {
    const { amount, reason } = req.body;
    
    // Populate bookingId with vehicleId needed for the update
    const payment = await Payment.findById(req.params.id)
      .populate('userId', 'name email')
      .populate({ 
          path: 'bookingId', 
          select: 'bookingId vehicleId' // Select vehicleId from booking
      }); 
    
    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }
    if (payment.paymentStatus !== 'completed') {
      return res.status(400).json({ success: false, message: 'Can only refund completed payments' });
    }
    const refundAmount = amount || payment.amount;

    const refund = await stripe.refunds.create({
      payment_intent: payment.stripePaymentIntentId,
      amount: Math.round(refundAmount * 100)
    });

    payment.paymentStatus = 'refunded';
    payment.refundAmount = refundAmount;
    payment.refundReason = reason;
    payment.refundDate = new Date();
    payment.gatewayResponse = { ...payment.gatewayResponse, refund };
    await payment.save();
    
    // Update booking status
    await Booking.findByIdAndUpdate(payment.bookingId._id, { 
      bookingStatus: 'cancelled',
      cancellationReason: `Refunded by admin: ${reason || 'No reason provided'}`
    });

    // Make the vehicle available again
    await Vehicle.findByIdAndUpdate(payment.bookingId.vehicleId, { vehicleStatus: 'available' });

    // Send confirmation email
    try {
      await sendEmail({
        email: payment.userId.email,
        subject: `Refund Processed for Booking ${payment.bookingId.bookingId}`,
        html: emailTemplates.refundConfirmation(payment, payment.userId)
      });
    } catch (emailError) {
      console.error('Refund confirmation email failed to send:', emailError);
    }

    res.json({
      success: true,
      message: 'Refund processed successfully',
      data: { payment } // Send back the updated payment object
    });
  } catch (error) {
    console.error("Admin Refund Error:", error); // Log the specific error
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all payments (Admin) with search across related Booking
// @route   GET /api/payments/all
// @access  Private (Admin)
const getAllPayments = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, paymentMethod, search } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);
    const skip = (pageNum - 1) * limitNum;

    const pipeline = [];

    const initialMatch = {};
    if (status && status !== 'all') {
      initialMatch.paymentStatus = status;
    }
    if (paymentMethod && paymentMethod !== 'all') {
      initialMatch.paymentMethod = paymentMethod;
    }
    if (Object.keys(initialMatch).length > 0) {
        pipeline.push({ $match: initialMatch });
    }

    pipeline.push({
      $lookup: { from: 'bookings', localField: 'bookingId', foreignField: '_id', as: 'bookingInfo' }
    });
    pipeline.push({ $unwind: { path: '$bookingInfo', preserveNullAndEmptyArrays: true } });
    pipeline.push({ $lookup: { from: 'users', localField: 'userId', foreignField: '_id', as: 'userInfo' } });
    pipeline.push({ $unwind: { path: '$userInfo', preserveNullAndEmptyArrays: true } });

    if (search) {
      const searchRegex = new RegExp(search, 'i');
      pipeline.push({
        $match: {
          $or: [
            { paymentId: searchRegex },
            { transactionReference: searchRegex },
            { 'bookingInfo.bookingId': searchRegex }
          ]
        }
      });
    }

     pipeline.push({
        $project: {
            _id: 1, paymentId: 1, amount: 1, paymentStatus: 1, createdAt: 1,
            bookingId: { _id: '$bookingInfo._id', bookingId: '$bookingInfo.bookingId' },
            userId: { _id: '$userInfo._id', name: '$userInfo.name', email: '$userInfo.email' }
        }
    });

    const countPipeline = [...pipeline];
    countPipeline.push({ $count: 'totalDocs' });
    const countResult = await Payment.aggregate(countPipeline);
    const totalDocs = countResult[0]?.totalDocs || 0;
    const totalPages = Math.ceil(totalDocs / limitNum);

    pipeline.push({ $sort: { createdAt: -1 } });
    pipeline.push({ $skip: skip });
    pipeline.push({ $limit: limitNum });

    const payments = await Payment.aggregate(pipeline);

    res.json({
      success: true,
      data: payments,
      pagination: {
        page: pageNum, limit: limitNum, totalPages, totalDocs,
        hasNextPage: pageNum < totalPages, hasPrevPage: pageNum > 1,
      },
    });
  } catch (error) {
    console.error("Error fetching payments with aggregation:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Generate payment report
// @route   GET /api/payments/report
// @access  Private (Admin)
const generatePaymentReport = async (req, res) => {
  try {
    const { startDate, endDate, groupBy = 'day' } = req.query;
    let matchStage = { paymentStatus: 'completed' };
    if (startDate && endDate) {
      matchStage.paymentDate = { $gte: new Date(startDate), $lte: new Date(endDate) };
    }
    let groupStage = {};
    if (groupBy === 'day') {
      groupStage = { _id: { year: { $year: '$paymentDate' }, month: { $month: '$paymentDate' }, day: { $dayOfMonth: '$paymentDate' } } };
    } else if (groupBy === 'month') {
      groupStage = { _id: { year: { $year: '$paymentDate' }, month: { $month: '$paymentDate' } } };
    }
    const report = await Payment.aggregate([
      { $match: matchStage },
      { $group: { ...groupStage, totalAmount: { $sum: '$amount' }, count: { $sum: 1 }, avgAmount: { $avg: '$amount' } } },
      { $sort: { '_id.year': -1, '_id.month': -1, '_id.day': -1 } }
    ]);
    res.json({ success: true, data: { report } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Handle Stripe webhook
// @route   POST /api/payments/webhook
// @access  Public (Stripe webhook)
const handleWebhook = async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.log(`Webhook signature verification failed.`, err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }
  switch (event.type) {
    case 'payment_intent.succeeded':
      const paymentIntent = event.data.object;
      await Payment.findOneAndUpdate(
          { stripePaymentIntentId: paymentIntent.id }, 
          { 
              paymentStatus: 'completed', paymentDate: new Date(),
              bookingId: paymentIntent.metadata.bookingId, userId: paymentIntent.metadata.userId,
              amount: paymentIntent.amount / 100, paymentMethod: 'stripe',
              transactionReference: paymentIntent.id, gatewayResponse: { /* ... */ } 
          }, 
          { upsert: true, new: true }
      );
      await Booking.findByIdAndUpdate(paymentIntent.metadata.bookingId, { bookingStatus: 'confirmed' });
      break;
    case 'payment_intent.payment_failed':
      const failedPayment = event.data.object;
      await Payment.findOneAndUpdate({ stripePaymentIntentId: failedPayment.id }, { paymentStatus: 'failed' });
      break;
    default:
      console.log(`Unhandled event type ${event.type}`);
  }
  res.json({ received: true });
};


// @desc    Get daily payment summary for chart (Admin)
// @route   GET /api/payments/summary
// @access  Private (Admin)
const getPaymentSummary = async (req, res) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const summary = await Payment.aggregate([
      // 1. Filter for relevant payments in the last 30 days
      {
        $match: {
          paymentDate: { $gte: thirtyDaysAgo },
          paymentStatus: { $in: ['completed', 'refunded'] }
        }
      },
      // 2. Group by date and calculate totals
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$paymentDate" } },
          totalRevenue: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "completed"] }, "$amount", 0] }
          },
          totalRefunds: {
            $sum: { $cond: [{ $eq: ["$paymentStatus", "refunded"] }, "$refundAmount", 0] }
          }
        }
      },
      // 3. Sort by date
      { $sort: { _id: 1 } },
      // 4. Rename fields for easier use on the frontend
      {
        $project: {
          _id: 0,
          date: "$_id",
          revenue: "$totalRevenue",
          refunds: "$totalRefunds"
        }
      }
    ]);
    
    res.json({ success: true, data: summary });
  } catch (error) {
    console.error('Payment summary error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate payment summary.' });
  }
};

module.exports = {
  createPaymentIntent,
  confirmPayment,
  sendPaymentOtp,
  confirmPaymentWithOtp,
  getPaymentHistory,
  processRefund,
  getAllPayments,
  generatePaymentReport,
  getPaymentSummary,
  handleWebhook
};