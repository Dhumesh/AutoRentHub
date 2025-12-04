// routes/payment.js
const express = require('express');
const router = express.Router();
const {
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
} = require('../controllers/paymentController');
const { protect, admin } = require('../middleware/auth');
const { 
  validatePayment, 
  validateObjectId,
  validatePaginationQuery,
  validateOtpConfirmation // Make sure this is imported
} = require('../middleware/validation');

// Public routes (Webhook)
router.post('/webhook', express.raw({type: 'application/json'}), handleWebhook);

// Protected routes (Customer)
router.post('/create-intent', protect, validatePayment, createPaymentIntent);
router.post('/confirm', protect, confirmPayment);

// --- ✅ THIS IS THE SECTION TO FIX ---

// ❌ Incorrect Route Definition (This is what you currently have)
// router.post('/send-otp/:bookingId', protect, validateObjectId, sendPaymentOtp);

// ✅ Corrected Route Definition (Replace the line above with this one)
// The parameter is now ':id', which matches what the `validateObjectId` middleware expects.
router.post('/send-otp/:id', protect, validateObjectId, sendPaymentOtp);

// This route is already correct
router.post('/confirm-with-otp', protect, validateOtpConfirmation, confirmPaymentWithOtp);

// ------------------------------------

router.get('/history', protect, validatePaginationQuery, getPaymentHistory);

// Protected routes (Admin)
router.get('/all', protect, admin, validatePaginationQuery, getAllPayments);
router.get('/report', protect, admin, generatePaymentReport);
router.post('/:id/refund', protect, admin, validateObjectId, processRefund);

router.get('/summary', protect, admin, getPaymentSummary);

module.exports = router;