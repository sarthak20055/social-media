// models/Post.js
// Defines the Post schema/collection.

const mongoose = require('mongoose');

const PostSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    caption: {
      type: String,
      trim: true,
      maxlength: 2200,
      default: '',
    },
    image: {
      type: String, // path to uploaded post image
      default: '',
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    commentsCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

// Index to speed up "latest posts" feed queries
PostSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Post', PostSchema);
