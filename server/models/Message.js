// backend/models/Message.js
const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    chatType: { // 'individual' or 'group'
      type: String,
      enum: ['individual', 'group'],
      required: true
    },
    receiver: { // For individual chats
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: function() { return this.chatType === 'individual'; }
    },
    group: { // For group chats
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: function() { return this.chatType === 'group'; }
    },
    content: {
      type: String,
      required: true,
      trim: true
    },
    type: { // Message type (for text, image, file, etc.)
      type: String,
      enum: ['text', 'image', 'file'],
      default: 'text'
    },
    timestamp: {
      type: Date,
      default: Date.now,
      required: true
    },
    // For individual chats: 'read' means the receiver has read it
    read: {
      type: Boolean,
      default: false,
      // Required only if individual, as group read status is handled by 'readBy'
      required: function() { return this.chatType === 'individual'; }
    },
    // NEW: For group chats: array of user IDs who have read this message
    readBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ]
  },
  {
    timestamps: true, // Adds createdAt and updatedAt automatically
  }
);

// Add an index for faster message retrieval by chat
messageSchema.index({ chatType: 1, receiver: 1, group: 1, timestamp: -1 });
messageSchema.index({ sender: 1, timestamp: -1 });
messageSchema.index({ group: 1, 'readBy': 1 }); // Index for group read status

module.exports = mongoose.model('Message', messageSchema);