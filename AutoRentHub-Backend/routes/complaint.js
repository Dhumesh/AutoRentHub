const express = require('express');
const router = express.Router();
const { protect, admin } = require('../middleware/auth');
const {
  createComplaint,
  getMyComplaints,
  getAllComplaints,
  updateComplaint,
  deleteComplaint,
  respondToComplaint,
  adminDeleteComplaint
} = require('../controllers/complaintController');

// User routes
router.post('/', protect, createComplaint);
router.get('/me', protect, getMyComplaints);
router.put('/:id', protect, updateComplaint);
router.delete('/:id', protect, deleteComplaint);

// Admin routes
router.get('/', protect, admin, getAllComplaints);
router.put('/:id/respond', protect, admin, respondToComplaint);
router.delete('/:id/admin', protect, admin, adminDeleteComplaint);

module.exports = router;


