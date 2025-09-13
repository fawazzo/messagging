// backend/controllers/messageController.js
const Message = require('../models/Message');
const User = require('../models/User');
const Group = require('../models/Group');
const mongoose = require('mongoose');

// Helper function to handle populating a message for consistent response
// This function will now return a plain JavaScript object for consistency.
// It's used when fetching individual messages or the last message in conversations.
const populateMessageForClient = async (msgDoc) => {
  // Use .findById() to get a fresh document and then populate and lean.
  // This ensures the document is always converted to a plain object.
  const populated = await Message.findById(msgDoc._id)
    .populate('sender', 'username name')
    .populate('receiver', 'username name') // Will be null for groups
    .populate('group', 'name')             // Will be null for individuals
    .lean() // CRITICAL: Converts Mongoose document to plain JavaScript object
    .exec();
  return populated;
};

// @desc    Get messages for a specific chat (individual or group)
// @route   GET /api/messages/:chatId?type=individual OR /api/messages/:groupId?type=group
// @access  Private
const getChatMessages = async (req, res) => {
  try {
    const { chatId } = req.params; // This can be either otherUserId or groupId
    const { type } = req.query; // 'individual' or 'group'
    const userId = req.user._id;

    if (!type || !['individual', 'group'].includes(type)) {
      return res.status(400).json({ message: 'Invalid chat type specified (must be individual or group)' });
    }

    let messages;
    if (type === 'individual') {
      messages = await Message.find({
        chatType: 'individual',
        $or: [
          { sender: userId, receiver: chatId },
          { sender: chatId, receiver: userId },
        ],
      })
        .sort('timestamp')
        .populate('sender', 'username name')
        .populate('receiver', 'username name')
        .lean(); // Return plain objects

      // Mark messages as read for the current user when they view the individual conversation
      await Message.updateMany(
        { sender: chatId, receiver: userId, chatType: 'individual', read: false },
        { $set: { read: true } }
      );
    } else { // type === 'group'
      // Ensure the current user is a member of this group before fetching messages
      const group = await Group.findById(chatId);
      if (!group || !group.members.some(memberId => String(memberId) === String(userId))) {
        return res.status(403).json({ message: 'Not authorized to view messages for this group' });
      }

      messages = await Message.find({
        chatType: 'group',
        group: chatId,
      })
        .sort('timestamp')
        .populate('sender', 'username name')
        .populate('group', 'name')
        .lean(); // Return plain objects

      // NEW: Mark group messages as read for the current user
      // Add current user's ID to the 'readBy' array for all unread messages in this group
      await Message.updateMany(
        {
          group: chatId,
          sender: { $ne: userId }, // Don't mark messages current user sent
          'readBy': { $ne: userId } // Only messages NOT already read by this user
        },
        { $addToSet: { readBy: userId } } // $addToSet prevents duplicates
      );
    }

    res.json(messages); // These messages are already populated and lean
  } catch (error) {
    console.error('Error fetching chat messages:', error);
    res.status(500).json({ message: 'Server error fetching chat messages' });
  }
};

// @desc    Send a message (primarily handled by Socket.IO now, but this is the REST fallback/model logic)
// @route   POST /api/messages
// @access  Private
const sendMessage = async (req, res) => {
  const { recipientId, chatType, content } = req.body;
  const senderId = req.user._id;

  try {
    if (!recipientId || !chatType || !content) {
      return res.status(400).json({ message: 'Recipient ID, chat type, and content are required' });
    }

    let message;
    if (chatType === 'individual') {
      const receiverExists = await User.findById(recipientId);
      if (!receiverExists) {
        return res.status(404).json({ message: 'Receiver not found' });
      }
      message = new Message({
        sender: senderId,
        receiver: recipientId,
        content,
        chatType: 'individual',
        read: false // Mark as unread for the receiver
      });
    } else if (chatType === 'group') {
      const group = await Group.findById(recipientId);
      if (!group || !group.members.some(memberId => String(memberId) === String(senderId))) {
        return res.status(403).json({ message: 'Not authorized to send messages to this group' });
      }
      message = new Message({
        sender: senderId,
        group: recipientId,
        content,
        chatType: 'group',
        readBy: [senderId] // Creator of the message has already "read" it by sending it
      });
    } else {
      return res.status(400).json({ message: 'Invalid chatType specified' });
    }

    const savedMessage = await message.save();
    // For REST API response, populate and lean for consistency
    const populatedMessage = await Message.findById(savedMessage._id)
      .populate('sender', 'username name')
      .populate('receiver', 'username name') // Null for group
      .populate('group', 'name')             // Null for individual
      .lean();

    res.status(201).json(populatedMessage);
  } catch (error) {
    console.error('Error sending message (REST):', error);
    res.status(500).json({ message: 'Server error sending message' });
  }
};


// @desc    Mark messages in a specific chat as read for the current user
// @route   PUT /api/messages/mark-as-read/:chatId
// @access  Private
const markMessagesAsRead = async (req, res) => {
  try {
    const { chatId } = req.params;
    const { type: chatType } = req.query; // Alias 'type' to 'chatType'
    const currentUserId = req.user._id;

    if (!chatId || !chatType) {
      return res.status(400).json({ message: 'Chat ID and type are required.' });
    }

    let modifiedCount = 0;
    if (chatType === 'individual') {
      const result = await Message.updateMany(
        { sender: chatId, receiver: currentUserId, chatType: 'individual', read: false },
        { $set: { read: true } }
      );
      modifiedCount = result.nModified;
    } else if (chatType === 'group') {
      const result = await Message.updateMany(
        {
          group: chatId,
          sender: { $ne: currentUserId }, // Messages not sent by the current user
          readBy: { $ne: currentUserId }  // Messages not already read by this user
        },
        { $addToSet: { readBy: currentUserId } } // Add user to readBy array
      );
      modifiedCount = result.nModified;
    } else {
      return res.status(400).json({ message: 'Invalid chatType specified.' });
    }

    console.log(`User ${currentUserId} marked messages as read in chat ${chatId} (${chatType}). Modified count: ${modifiedCount}`);

    res.status(200).json({ message: 'Messages marked as read', modifiedCount: modifiedCount });

  } catch (error) {
    console.error('Error marking messages as read:', error);
    res.status(500).json({ message: 'Server error marking messages as read.' });
  }
};


// @desc    Get conversations for a user (list of contacts/groups with whom user has exchanged messages)
// @route   GET /api/messages/conversations
// @access  Private
const getConversations = async (req, res) => {
  try {
    const userId = req.user._id; // Current logged-in user's ID

    // --- Individual Conversations ---
    const individualConversations = await Message.aggregate([
      {
        $match: {
          chatType: 'individual',
          $or: [{ sender: userId }, { receiver: userId }],
        },
      },
      {
        $sort: { timestamp: -1 } // Sort to get the latest message for each conversation
      },
      {
        $group: {
          _id: {
            $cond: [
              { $eq: ['$sender', userId] },
              '$receiver', // If sender is current user, group by receiver
              '$sender',   // If receiver is current user, group by sender
            ],
          },
          lastMessageId: { $first: '$_id' }, // Get ID of the last message
          lastMessageContent: { $first: '$content' }, // Get content of the last message
          lastMessageTimestamp: { $first: '$timestamp' }, // Get timestamp of the last message
          lastMessageSenderId: { $first: '$sender' }, // Get sender of the last message
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'otherUser',
        },
      },
      { $unwind: '$otherUser' },
      {
        $project: {
          _id: '$otherUser._id',
          name: '$otherUser.name',
          username: '$otherUser.username',
          chatType: 'individual',
          lastMessageContent: 1,
          lastMessageTimestamp: 1,
          lastMessageSenderId: 1,
        },
      },
    ]);

    // Count unread messages for individual conversations
    for (const conv of individualConversations) {
      conv.unreadCount = await Message.countDocuments({
        sender: conv._id, // Messages from the other user
        receiver: userId,   // To the current user
        chatType: 'individual',
        read: false
      });
      conv.isLastMessageSentByMe = String(conv.lastMessageSenderId) === String(userId);
    }


    // --- Group Conversations ---
    const groupConversations = await Group.aggregate([
      {
        $match: {
          members: userId // Only groups the current user is a member of
        }
      },
      {
        $lookup: {
          from: 'messages',
          let: { groupId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$group', '$$groupId'] },
                    { $eq: ['$chatType', 'group'] }
                  ]
                }
              }
            },
            { $sort: { timestamp: -1 } }, // Get latest message for this group
            { $limit: 1 }
          ],
          as: 'lastMessage'
        }
      },
      { $unwind: { path: '$lastMessage', preserveNullAndEmptyArrays: true } },

      {
        $lookup: {
          from: 'users',
          localField: 'lastMessage.sender',
          foreignField: '_id',
          as: 'lastMessageSenderUser'
        }
      },
      { $unwind: { path: '$lastMessageSenderUser', preserveNullAndEmptyArrays: true } },

      {
        $project: {
          _id: '$_id', // Group ID as conversation ID
          name: '$name', // Group name
          chatType: 'group',
          lastMessageContent: '$lastMessage.content',
          lastMessageTimestamp: '$lastMessage.timestamp',
          lastMessageSender: {
            _id: '$lastMessageSenderUser._id',
            username: '$lastMessageSenderUser.username',
            name: '$lastMessageSenderUser.name'
          },
          members: '$members', // Keep members array if ConversationList needs them
          admin: '$admin',     // Keep admin id
        }
      },
    ]);

    // Calculate unread messages for group conversations
    for (const conv of groupConversations) {
      conv.unreadCount = await Message.countDocuments({
        group: conv._id,
        chatType: 'group',
        sender: { $ne: userId }, // Messages not sent by current user
        readBy: { $ne: userId } // IMPORTANT: Not read by the current user
      });
      conv.isLastMessageSentByMe = conv.lastMessageContent && conv.lastMessageSender && String(conv.lastMessageSender._id) === String(userId);
    }

    // Combine and sort all conversations
    const allConversations = [...individualConversations, ...groupConversations];

    allConversations.sort((a, b) => {
      const tsA = a.lastMessageTimestamp ? new Date(a.lastMessageTimestamp).getTime() : 0;
      const tsB = b.lastMessageTimestamp ? new Date(b.lastMessageTimestamp).getTime() : 0;
      return tsB - tsA; // Descending order (latest first)
    });

    res.json(allConversations);

  } catch (error) {
    console.error("Error fetching conversations:", error);
    res.status(500).json({ message: 'Server error fetching conversations' });
  }
};


module.exports = { getChatMessages, sendMessage, getConversations, markMessagesAsRead };