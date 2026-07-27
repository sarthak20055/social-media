// controllers/followController.js
// Handles following/unfollowing users and listing followers/following.

const Follow = require('../models/Follow');
const User = require('../models/User');

// @route   POST /api/follow/:id
// @desc    Follow a user
// @access  Private
exports.followUser = async (req, res) => {
  try {
    const targetId = req.params.id;

    if (targetId === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot follow yourself' });
    }

    const targetUser = await User.findById(targetId);
    if (!targetUser) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const existing = await Follow.findOne({ follower: req.user._id, following: targetId });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Already following this user' });
    }

    await Follow.create({ follower: req.user._id, following: targetId });

    // Update counters on both users
    await User.findByIdAndUpdate(req.user._id, { $inc: { followingCount: 1 } });
    await User.findByIdAndUpdate(targetId, { $inc: { followersCount: 1 } });

    res.status(201).json({ success: true, message: `You are now following ${targetUser.username}` });
  } catch (error) {
    console.error('FollowUser Error:', error.message);
    res.status(500).json({ success: false, message: 'Server error following user' });
  }
};

// @route   DELETE /api/follow/:id
// @desc    Unfollow a user
// @access  Private
exports.unfollowUser = async (req, res) => {
  try {
    const targetId = req.params.id;

    const existing = await Follow.findOneAndDelete({ follower: req.user._id, following: targetId });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'You are not following this user' });
    }

    // Update counters on both users (never go below 0)
    await User.findByIdAndUpdate(req.user._id, { $inc: { followingCount: -1 } });
    await User.findByIdAndUpdate(targetId, { $inc: { followersCount: -1 } });

    res.json({ success: true, message: 'Unfollowed successfully' });
  } catch (error) {
    console.error('UnfollowUser Error:', error.message);
    res.status(500).json({ success: false, message: 'Server error unfollowing user' });
  }
};

// @route   GET /api/follow/:id/followers
// @desc    Get list of a user's followers
// @access  Public
exports.getFollowers = async (req, res) => {
  try {
    const follows = await Follow.find({ following: req.params.id }).populate(
      'follower',
      'username avatar fullName bio'
    );
    const followers = follows.map((f) => f.follower);
    res.json({ success: true, followers });
  } catch (error) {
    console.error('GetFollowers Error:', error.message);
    res.status(500).json({ success: false, message: 'Server error fetching followers' });
  }
};

// @route   GET /api/follow/:id/following
// @desc    Get list of users that a user is following
// @access  Public
exports.getFollowing = async (req, res) => {
  try {
    const follows = await Follow.find({ follower: req.params.id }).populate(
      'following',
      'username avatar fullName bio'
    );
    const following = follows.map((f) => f.following);
    res.json({ success: true, following });
  } catch (error) {
    console.error('GetFollowing Error:', error.message);
    res.status(500).json({ success: false, message: 'Server error fetching following list' });
  }
};
