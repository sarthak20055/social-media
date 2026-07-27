// server.js
// Entry point for the Social Media Platform backend.
// Sets up Express, connects to MongoDB, wires up routes and middleware,
// and serves the static vanilla-JS frontend + uploaded images.

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');

// Route imports
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const postRoutes = require('./routes/postRoutes');
const commentRoutes = require('./routes/commentRoutes');
const followRoutes = require('./routes/followRoutes');

const app = express();

// ------------------------------------------------------------------
// Connect to MongoDB
// ------------------------------------------------------------------
connectDB();

// ------------------------------------------------------------------
// Global Middleware
// ------------------------------------------------------------------
app.use(cors()); // allow the frontend (served separately or via same origin) to call the API
app.use(express.json()); // parse application/json bodies
app.use(express.urlencoded({ extended: true })); // parse form bodies

// Serve uploaded images statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Serve the vanilla JS frontend (client/public) as static files
app.use(express.static(path.join(__dirname, '..', 'client', 'public')));

// ------------------------------------------------------------------
// API Routes
// ------------------------------------------------------------------
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/follow', followRoutes);

// Simple health check route
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'Social Media API is running 🚀' });
});

// ------------------------------------------------------------------
// Fallback: send index.html for any non-API route (simple SPA-style routing)
// ------------------------------------------------------------------
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
  res.sendFile(path.join(__dirname, '..', 'client', 'public', 'index.html'));
});

// ------------------------------------------------------------------
// Global Error Handler (catches Multer errors, etc.)
// ------------------------------------------------------------------
app.use((err, req, res, next) => {
  console.error('Global Error Handler:', err.message);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Something went wrong on the server',
  });
});

// ------------------------------------------------------------------
// Start Server
// ------------------------------------------------------------------
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});

module.exports = app;
