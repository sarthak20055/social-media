// controllers/userController.js
// Handles user profile viewing, editing, and dashboard statistics.

const User = require('../models/User');
const Post = require('../models/Post');
const Follow = require('../models/Follow');

// @route   GET /api/users/:id
// @desc    Get a user's public profile
// @access  Public
exports.getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // If requester is logged in, check whether they follow this user
    let isFollowing = false;
    if (req.user) {
      const followDoc = await Follow.findOne({ follower: req.user._id, following: user._id });
      isFollowing = !!followDoc;
    }

    res.json({ success: true, user, isFollowing });
  } catch (error) {
    console.error('GetUserProfile Error:', error.message);
    res.status(500).json({ success: false, message: 'Server error fetching profile' });
  }
};

// @route   PUT /api/users/me
// @desc    Edit current user's profile (bio, fullName, avatar)
// @access  Private
exports.updateProfile = async (req, res) => {
  try {
    const { bio, fullName } = req.body;
    const updates = {};

    if (bio !== undefined) updates.bio = bio;
    if (fullName !== undefined) updates.fullName = fullName;

    // If a new profile photo was uploaded via multer
    if (req.file) {
      updates.avatar = `/uploads/profiles/${req.file.filename}`;
    }

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    res.json({ success: true, message: 'Profile updated successfully', user });
  } catch (error) {
    console.error('UpdateProfile Error:', error.message);
    res.status(500).json({ success: false, message: 'Server error updating profile' });
  }
};

// @route   GET /api/users/me/dashboard
// @desc    Get dashboard data: my posts + stats
// @access  Private
exports.getDashboard = async (req, res) => {
  try {
    const myPosts = await Post.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .populate('user', 'username avatar fullName');

    const totalLikes = myPosts.reduce((sum, post) => sum + post.likes.length, 0);
    const totalComments = myPosts.reduce((sum, post) => sum + post.commentsCount, 0);

    res.json({
      success: true,
      stats: {
        postsCount: myPosts.length,
        followersCount: req.user.followersCount,
        followingCount: req.user.followingCount,
        totalLikes,
        totalComments,
      },
      posts: myPosts,
    });
  } catch (error) {
    console.error('GetDashboard Error:', error.message);
    res.status(500).json({ success: false, message: 'Server error fetching dashboard' });
  }
};

// @route   GET /api/users/search/:query
// @desc    Search users by username
// @access  Public
exports.searchUsers = async (req, res) => {
  try {
    const query = req.params.query;
    const users = await User.find({
      username: { $regex: query, $options: 'i' },
    }).limit(10);

    res.json({ success: true, users });
  } catch (error) {
    console.error('SearchUsers Error:', error.message);
    res.status(500).json({ success: false, message: 'Server error searching users' });
  }
};
