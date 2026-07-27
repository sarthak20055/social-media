// routes/followRoutes.js
// Follow/unfollow endpoints and followers/following lists.

const express = require('express');
const router = express.Router();
const {
  followUser,
  unfollowUser,
  getFollowers,
  getFollowing,
} = require('../controllers/followController');
const { protect } = require('../middleware/auth');

router.post('/:id', protect, followUser);
router.delete('/:id', protect, unfollowUser);
router.get('/:id/followers', getFollowers);
router.get('/:id/following', getFollowing);

module.exports = router;
