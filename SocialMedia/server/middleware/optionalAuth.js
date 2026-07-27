// middleware/optionalAuth.js
// Attaches req.user if a valid token is present, but does NOT block the
// request if there is no token. Useful for public routes like viewing a
// profile, where we still want to know "isFollowing" for a logged-in viewer.

const jwt = require('jsonwebtoken');
const User = require('../models/User');

const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id);
      if (user) req.user = user;
    }
  } catch (error) {
    // Ignore errors - treat as unauthenticated
  }
  next();
};

module.exports = optionalAuth;
