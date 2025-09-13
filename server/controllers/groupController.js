// backend/controllers/groupController.js
const Group = require('../models/Group');
const User = require('../models/User');
const mongoose = require('mongoose');

// @desc    Create a new group
// @route   POST /api/groups
// @access  Private
const createGroup = async (req, res) => {
  const { name, members } = req.body; // `members` from frontend will be array of strings (user IDs)

  try {
    // 1. Basic validation for request body
    if (!name || !members || !Array.isArray(members) || members.length === 0) {
      return res.status(400).json({ message: 'Group name and at least one member are required' });
    }

    // 2. Convert member IDs from strings to Mongoose ObjectIds
    const memberObjectIds = members.map(id => {
      if (!mongoose.Types.ObjectId.isValid(id)) { // Validate ID format
        throw new Error('Invalid member ID format');
      }
      return new mongoose.Types.ObjectId(id);
    });

    const adminId = req.user._id; // This is already a Mongoose ObjectId

    // 3. Ensure the current user (admin) is included in the members list
    // Use .some() with .equals() for robust ObjectId comparison
    if (!memberObjectIds.some(memberObjectId => memberObjectId.equals(adminId))) {
      memberObjectIds.push(adminId); // Add the admin's ObjectId if not present
    }

    // 4. Validate if all provided member IDs actually exist as users in DB
    const existingUsers = await User.find({ '_id': { $in: memberObjectIds } });
    if (existingUsers.length !== memberObjectIds.length) {
      // Find which IDs are invalid to give more specific feedback
      const validUserIds = existingUsers.map(user => user._id.toString());
      const invalidIds = memberObjectIds.filter(id => !validUserIds.includes(id.toString()));
      return res.status(400).json({ message: `One or more member IDs are invalid: ${invalidIds.map(id => id.toString()).join(', ')}` });
    }

    // 5. Check if a group with this name already exists
    const groupExists = await Group.findOne({ name });
    if (groupExists) {
      return res.status(400).json({ message: 'Group name already taken' });
    }

    // 6. Create the new group
    const group = await Group.create({
      name,
      members: memberObjectIds, // Use the converted ObjectIds for storage
      admin: adminId
    });

    // 7. Populate members and admin for the response (for client display)
    // CRITICAL FIX: Fetch the created group again by its ID and then populate
    // and use .lean() to ensure a plain JS object for the response.
    const populatedGroup = await Group.findById(group._id)
                                 .populate('members', 'username name')
                                 .populate('admin', 'username name')
                                 .lean() // Ensure a plain JavaScript object
                                 .exec(); // Execute the query

    res.status(201).json(populatedGroup);

  } catch (error) {
    // Catch specific validation error for invalid ID format
    if (error.message === 'Invalid member ID format') {
        return res.status(400).json({ message: error.message });
    }
    console.error('Error creating group:', error);
    res.status(500).json({ message: 'Server error creating group' });
  }
};

// @desc    Get all groups the current user is a member of
// @route   GET /api/groups
// @access  Private
const getUserGroups = async (req, res) => {
  try {
    const userId = req.user._id;
    const groups = await Group.find({ members: userId })
                              .populate('members', 'username name')
                              .populate('admin', 'username name')
                              .sort({ createdAt: -1 })
                              .lean(); // Add .lean() here too for consistency

    res.json(groups);
  } catch (error) {
    console.error('Error fetching user groups:', error);
    res.status(500).json({ message: 'Server error fetching groups' });
  }
};

module.exports = {
  createGroup,
  getUserGroups
};