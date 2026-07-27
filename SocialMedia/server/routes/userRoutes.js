// routes/userRoutes.js
// User profile endpoints: view profile, edit profile, dashboard, search.

const express = require('express');
const router = express.Router();
const {
  getUserProfile,
  updateProfile,
  getDashboard,
  searchUsers,
} = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const optionalAuth = require('../middleware/optionalAuth');
const upload = require('../middleware/upload');

// NOTE: specific routes ('/me/dashboard', '/search/:query') must be
// declared BEFORE the generic '/:id' route to avoid being shadowed.
router.get('/me/dashboard', protect, getDashboard);
router.put('/me', protect, upload.single('avatar'), updateProfile);
router.get('/search/:query', searchUsers);
router.get('/:id', optionalAuth, getUserProfile);

module.exports = router;
