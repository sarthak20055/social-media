// controllers/commentController.js
// Handles adding, viewing, and deleting comments on posts.

const Comment = require('../models/Comment');
const Post = require('../models/Post');

// @route   GET /api/posts/:id/comments
// @desc    Get all comments for a post
// @access  Public
exports.getComments = async (req, res) => {
  try {
    const comments = await Comment.find({ post: req.params.id })
      .sort({ createdAt: -1 })
      .populate('user', 'username avatar');

    res.json({ success: true, comments });
  } catch (error) {
    console.error('GetComments Error:', error.message);
    res.status(500).json({ success: false, message: 'Server error fetching comments' });
  }
};

// @route   POST /api/posts/:id/comments
// @desc    Add a comment to a post
// @access  Private
exports.addComment = async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ success: false, message: 'Comment text is required' });
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ success: false, message: 'Post not found' });
    }

    const comment = await Comment.create({
      post: post._id,
      user: req.user._id,
      text: text.trim(),
    });

    // Increment comment count on the post
    post.commentsCount += 1;
    await post.save();

    const populatedComment = await comment.populate('user', 'username avatar');

    res.status(201).json({ success: true, message: 'Comment added', comment: populatedComment });
  } catch (error) {
    console.error('AddComment Error:', error.message);
    res.status(500).json({ success: false, message: 'Server error adding comment' });
  }
};

// @route   DELETE /api/comments/:id
// @desc    Delete a comment. Only the comment owner can delete it.
// @access  Private
exports.deleteComment = async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.id);
    if (!comment) {
      return res.status(404).json({ success: false, message: 'Comment not found' });
    }

    if (comment.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'You can only delete your own comments' });
    }

    const post = await Post.findById(comment.post);
    if (post && post.commentsCount > 0) {
      post.commentsCount -= 1;
      await post.save();
    }

    await comment.deleteOne();

    res.json({ success: true, message: 'Comment deleted successfully' });
  } catch (error) {
    console.error('DeleteComment Error:', error.message);
    res.status(500).json({ success: false, message: 'Server error deleting comment' });
  }
};
