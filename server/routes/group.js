const express = require('express');
const { createGroup, getUserGroups } = require('../controllers/groupController');
const { protect } = require('../middleware/auth');
const router = express.Router();

// Routes for Group management
router.route('/')
  .post(protect, createGroup)   // POST /api/groups - Create a new group
  .get(protect, getUserGroups); // GET /api/groups - Get all groups the user is a member of

// You can add more specific group routes here later if needed, e.g.,
// router.route('/:id/members').post(protect, addMemberToGroup);
// router.route('/:id').delete(protect, deleteGroup);

module.exports = router;