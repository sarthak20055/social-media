// routes/postRoutes.js
// Post CRUD endpoints, like/unlike, and nested comment routes.

const express = require('express');
const router = express.Router();
const {
  getFeed,
  getPostById,
  getPostsByUser,
  createPost,
  updatePost,
  deletePost,
  toggleLike,
} = require('../controllers/postController');
const { getComments, addComment } = require('../controllers/commentController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Feed & CRUD
router.get('/', getFeed);
router.get('/user/:id', getPostsByUser);
router.get('/:id', getPostById);
router.post('/', protect, upload.single('image'), createPost);
router.put('/:id', protect, upload.single('image'), updatePost);
router.delete('/:id', protect, deletePost);

// Likes
router.post('/:id/like', protect, toggleLike);

// Nested comments
router.get('/:id/comments', getComments);
router.post('/:id/comments', protect, addComment);

module.exports = router;
