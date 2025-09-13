// backend/routes/messages.js
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth'); // Assuming this is correct path for your auth middleware
const {
  getChatMessages,
  sendMessage,
  getConversations,
  markMessagesAsRead // <--- NEW: Import the markMessagesAsRead function
} = require('../controllers/messageController');

router.route('/')
  .post(protect, sendMessage); // POST /api/messages - Send a message (individual or group)

router.route('/conversations')
  .get(protect, getConversations); // GET /api/messages/conversations - Get list of conversations (individual & group)

// UPDATED ROUTE: To fetch messages for a specific chat (individual user or group)
// Example: GET /api/messages/65b3c2d4a7e8f9b0c1d2e3f4?type=individual
// Example: GET /api/messages/98c7b6a5d4e3f2g1h0i9j8k7?type=group
router.route('/:chatId')
  .get(protect, getChatMessages); // Use getChatMessages here

// <--- NEW ROUTE FOR MARKING MESSAGES AS READ ---
// Example: PUT /api/messages/mark-as-read/65b3c2d4a7e8f9b0c1d2e3f4?type=individual
router.route('/mark-as-read/:chatId')
  .put(protect, markMessagesAsRead); // <--- Add this line

module.exports = router;