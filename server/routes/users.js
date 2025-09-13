const express = require('express');
// Updated import: Include the new controller functions
const { searchUsers, getOnlineUserIds, isUserOnline } = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const router = express.Router();

// GET /api/users/search - Search for users by username or name
router.get('/search', protect, searchUsers);

// NEW: GET /api/users/online-status - Get a list of all currently online user IDs
router.get('/online-status', protect, getOnlineUserIds);

// NEW: GET /api/users/online/:userId - Check if a specific user is online
router.get('/online/:userId', protect, isUserOnline);


module.exports = router;