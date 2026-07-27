// controllers/postController.js
// Handles creating, reading, updating, deleting posts, and likes.

const Post = require('../models/Post');
const User = require('../models/User');
const Comment = require('../models/Comment');
const fs = require('fs');
const path = require('path');

// @route   GET /api/posts
// @desc    Get home feed - latest posts (paginated)
// @access  Public
exports.getFeed = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const posts = await Post.find()
      .sort({ createdAt: -1 }) // latest first
      .skip(skip)
      .limit(limit)
      .populate('user', 'username avatar fullName');

    const totalPosts = await Post.countDocuments();

    res.json({
      success: true,
      page,
      totalPages: Math.ceil(totalPosts / limit),
      totalPosts,
      hasMore: skip + posts.length < totalPosts,
      posts,
    });
  } catch (error) {
    console.error('GetFeed Error:', error.message);
    res.status(500).json({ success: false, message: 'Server error fetching feed' });
  }
};

// @route   GET /api/posts/:id
// @desc    Get a single post by id
// @access  Public
exports.getPostById = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id).populate('user', 'username avatar fullName');
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }
    res.json({ success: true, post });
  } catch (error) {
    console.error('GetPostById Error:', error.message);
    res.status(500).json({ success: false, message: 'Server error fetching post' });
  }
};

// @route   GET /api/posts/user/:id
// @desc    Get all posts by a specific user
// @access  Public
exports.getPostsByUser = async (req, res) => {
  try {
    const posts = await Post.find({ user: req.params.id })
      .sort({ createdAt: -1 })
      .populate('user', 'username avatar fullName');

    res.json({ success: true, posts });
  } catch (error) {
    console.error('GetPostsByUser Error:', error.message);
    res.status(500).json({ success: false, message: 'Server error fetching user posts' });
  }
};

// @route   POST /api/posts
// @desc    Create a new post (with optional image)
// @access  Private
exports.createPost = async (req, res) => {
  try {
    const { caption } = req.body;

    if (!caption && !req.file) {
      return res.status(400).json({ success: false, message: 'Post must have a caption or an image' });
    }

    const post = await Post.create({
      user: req.user._id,
      caption: caption || '',
      image: req.file ? `/uploads/posts/${req.file.filename}` : '',
    });

    // Increment user's post count
    await User.findByIdAndUpdate(req.user._id, { $inc: { postsCount: 1 } });

    const populatedPost = await post.populate('user', 'username avatar fullName');

    res.status(201).json({ success: true, message: 'Post created successfully', post: populatedPost });
  } catch (error) {
    console.error('CreatePost Error:', error.message);
    res.status(500).json({ success: false, message: 'Server error creating post' });
  }
};

// @route   PUT /api/posts/:id
// @desc    Edit a post (caption and/or image). Only the owner can edit.
// @access  Private
exports.updatePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    if (post.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only edit your own posts' });
    }

    if (req.body.caption !== undefined) post.caption = req.body.caption;

    if (req.file) {
      // Delete old image file if it exists
      if (post.image) {
        const oldPath = path.join(__dirname, '..', post.image);
        fs.unlink(oldPath, (err) => { if (err) console.log('Old image not deleted:', err.message); });
      }
      post.image = `/uploads/posts/${req.file.filename}`;
    }

    await post.save();
    const populatedPost = await post.populate('user', 'username avatar fullName');

    res.json({ success: true, message: 'Post updated successfully', post: populatedPost });
  } catch (error) {
    console.error('UpdatePost Error:', error.message);
    res.status(500).json({ success: false, message: 'Server error updating post' });
  }
};

// @route   DELETE /api/posts/:id
// @desc    Delete a post. Only the owner can delete.
// @access  Private
exports.deletePost = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    if (post.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only delete your own posts' });
    }

    // Remove image file from disk
    if (post.image) {
      const imgPath = path.join(__dirname, '..', post.image);
      fs.unlink(imgPath, (err) => { if (err) console.log('Image not deleted:', err.message); });
    }

    // Remove associated comments
    await Comment.deleteMany({ post: post._id });

    await post.deleteOne();

    // Decrement user's post count
    await User.findByIdAndUpdate(req.user._id, { $inc: { postsCount: -1 } });

    res.json({ success: true, message: 'Post deleted successfully' });
  } catch (error) {
    console.error('DeletePost Error:', error.message);
    res.status(500).json({ success: false, message: 'Server error deleting post' });
  }
};

// @route   POST /api/posts/:id/like
// @desc    Toggle like/unlike on a post
// @access  Private
exports.toggleLike = async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    const userId = req.user._id.toString();
    const alreadyLiked = post.likes.some((id) => id.toString() === userId);

    if (alreadyLiked) {
      // Unlike
      post.likes = post.likes.filter((id) => id.toString() !== userId);
    } else {
      // Like
      post.likes.push(req.user._id);
    }

    await post.save();

    res.json({
      success: true,
      liked: !alreadyLiked,
      likesCount: post.likes.length,
    });
  } catch (error) {
    console.error('ToggleLike Error:', error.message);
    res.status(500).json({ success: false, message: 'Server error toggling like' });
  }
};
