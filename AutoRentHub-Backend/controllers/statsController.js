// controllers/statsController.js
const Booking = require('../models/Booking');
const Vehicle = require('../models/Vehicle');
const Review = require('../models/Review'); // Assuming you have a Review model

// @desc    Get homepage statistics
// @route   GET /api/stats
// @access  Public
const getHomepageStats = async (req, res) => {
  try {
    // Run all database queries in parallel for better performance
    const [
      avgRatingResult,
      availableVehiclesCount,
      pickedUpBookingsCount,
      eligibleBookingsCount
    ] = await Promise.all([
      // 1. Calculate Average Rating
      Review.aggregate([
        { $group: { _id: null, avgRating: { $avg: '$rating' } } }
      ]),
      // 2. Count Available Vehicles
      Vehicle.countDocuments({ vehicleStatus: 'available' }),
      // 3. Count "On-Time Pickups" (bookings that became 'active' or 'completed')
      Booking.countDocuments({ bookingStatus: { $in: ['active', 'completed'] } }),
      // 4. Count total eligible bookings (to calculate percentage)
      Booking.countDocuments({ bookingStatus: { $in: ['confirmed', 'active', 'completed'] } })
    ]);

    // Format the results
    const avgRating = avgRatingResult[0]?.avgRating || 0;
    
    const onTimePickupRate = eligibleBookingsCount > 0 
      ? (pickedUpBookingsCount / eligibleBookingsCount) * 100 
      : 0;

    res.json({
      success: true,
      data: {
        avgRating,
        availableVehicles: availableVehiclesCount,
        onTimePickupRate
      }
    });

  } catch (error) {
    console.error("Error fetching homepage stats:", error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

module.exports = {
  getHomepageStats
};