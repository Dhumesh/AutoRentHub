// routes/stats.js
const express = require('express');
const router = express.Router();
const { getHomepageStats } = require('../controllers/statsController');

// This is a public route, so no protection is needed
router.get('/', getHomepageStats);

module.exports = router;