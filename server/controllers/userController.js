const User = require('../models/User');
// NEW: Import the online status utility to access the onlineUsers Map
const onlineStatusUtil = require('../utils/onlineStatus');

// @desc    Search for users by username or name
// @route   GET /api/users/search
// @access  Private (protected)
const searchUsers = async (req, res) => {
  const keyword = req.query.keyword
    ? {
        $or: [
          { username: { $regex: req.query.keyword, $options: 'i' } },
          { name: { $regex: req.query.keyword, $options: 'i' } },
        ],
      }
    : {};

  // Don't return the logged-in user themselves
  const users = await User.find({ ...keyword, _id: { $ne: req.user._id } }).select('-password');
  res.json(users);
};

// NEW: @desc    Get all currently online user IDs
// NEW: @route   GET /api/users/online-status
// NEW: @access  Private (protected)
const getOnlineUserIds = (req, res) => {
  const onlineUsers = onlineStatusUtil.getOnlineUsersMap();
  if (!onlineUsers) {
    // This case should ideally not happen if server.js initializes it correctly
    console.error('onlineUsers map not initialized in userController');
    return res.status(500).json({ message: 'Online user status service not available' });
  }
  res.json({ onlineUserIds: Array.from(onlineUsers.keys()) });
};

// NEW: @desc    Check if a specific user is online
// NEW: @route   GET /api/users/online/:userId
// NEW: @access  Private (protected)
const isUserOnline = (req, res) => {
  const targetUserId = req.params.userId;
  const onlineUsers = onlineStatusUtil.getOnlineUsersMap();
  if (!onlineUsers) {
    // This case should ideally not happen
    console.error('onlineUsers map not initialized in userController');
    return res.status(500).json({ message: 'Online user status service not available' });
  }
  res.json({ isOnline: onlineUsers.has(targetUserId) });
};

module.exports = { searchUsers, getOnlineUserIds, isUserOnline };