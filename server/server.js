// backend/index.js (or your main server file)
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const connectDB = require('./config/db');
require('dotenv').config();

// Route Imports
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const messageRoutes = require('./routes/messages');
const groupRoutes = require('./routes/group');

// NEW: Import the onlineStatus utility
const onlineStatusUtil = require('./utils/onlineStatus');

// Connect to MongoDB
connectDB();

const app = express();
const server = http.createServer(app);

// Use a Map for online users to easily add/remove/check presence
// Key: userId, Value: Set of socketIds (a user might have multiple tabs open)
const onlineUsers = new Map(); // Global map for tracking online users

// NEW: Initialize the onlineStatus utility with the onlineUsers map
onlineStatusUtil.setOnlineUsersMap(onlineUsers);

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173", // Your React frontend URL
    methods: ["GET", "POST"]
  }
});

app.use(cors({ origin: "http://localhost:5173" })); // For REST API
app.use(express.json()); // Body parser

// --- Define API Routes ---
app.use('/api/auth', authRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/users', userRoutes);

// Socket.IO for real-time messaging
io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  let userId; // Declare userId here to be accessible in disconnect

  // Event fired by frontend after login/dashboard load to identify the user
  socket.on('join_chat', (id) => {
    userId = id; // Store userId for this socket
    socket.join(userId); // Join a personal room for this user

    // Add user to onlineUsers map
    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }
    onlineUsers.get(userId).add(socket.id);
    console.log(`User ${userId} (socket: ${socket.id}) joined their chat room. Online sockets for ${userId}: ${onlineUsers.get(userId).size}`);

    // Notify all relevant users about this user coming online
    io.emit('user_status_change', { userId: userId, isOnline: true });
  });

  // Event for joining a group room
  socket.on('join_group_room', (groupId) => {
      if (!userId) {
          console.warn(`Attempted to join group room ${groupId} without known userId for socket ${socket.id}`);
          return;
      }
      socket.join(groupId);
      console.log(`User ${userId} (socket: ${socket.id}) joined group room: ${groupId}`);
  });

  // Event for leaving a group room
  socket.on('leave_group_room', (groupId) => {
    if (!userId) return;
    socket.leave(groupId);
    console.log(`User ${userId} (socket: ${socket.id}) left group room: ${groupId}`);
  });

  // Handle sending a message
  socket.on('send_message', async (data) => {
    // data should contain: { senderId, recipientId, chatType, content, clientTempId }
    console.log('Message received via socket:', data); // This should show clientTempId

    try {
        const Message = require('./models/Message'); // Ensure Message model is accessible

        const newMessage = new Message({
            sender: data.senderId,
            content: data.content,
            chatType: data.chatType,
            read: false,
            timestamp: new Date(), // Use backend timestamp for consistency
        });

        if (data.chatType === 'individual') {
            newMessage.receiver = data.recipientId;
        } else if (data.chatType === 'group') {
            newMessage.group = data.recipientId;
        } else {
            console.error('Invalid chatType:', data.chatType);
            socket.emit('message_error', { clientTempId: data.clientTempId, error: 'Invalid chat type' });
            return;
        }

        const savedMsg = await newMessage.save(); // Save to get the actual _id

        // Populate the saved message directly and convert to plain object
        let messageToEmit = await Message.findById(savedMsg._id)
            .populate('sender', 'username name')
            .populate('receiver', 'username name') // Will be null for group chats, that's fine
            .populate('group', 'name')             // Will be null for individual chats, that's fine
            .lean() // CRITICAL: Converts Mongoose document to plain JavaScript object
            .exec(); // Execute the query

        // Pass the clientTempId back to the frontend for optimistic update reconciliation
        if (data.clientTempId) {
            messageToEmit.clientTempId = data.clientTempId;
        }

        console.log('Message prepared for emission:', messageToEmit); // Verify clientTempId is here


        // Emit the message to the recipient(s) and sender.
        if (data.chatType === 'individual') {
            io.to(data.recipientId).emit('receive_message', messageToEmit);
            io.to(data.senderId).emit('receive_message', messageToEmit); // Emit to sender's personal room
        } else if (data.chatType === 'group') {
            // In group chats, the sender is also a member of the group room,
            // so emitting to the group room covers the sender as well.
            io.to(data.recipientId).emit('receive_message', messageToEmit);
        }

        // Update conversations list for all relevant users
        if (data.chatType === 'individual') {
            io.to(data.recipientId).emit('update_conversations');
            io.to(data.senderId).emit('update_conversations');
        } else if (data.chatType === 'group') {
            const Group = require('./models/Group'); // Ensure Group model is accessible
            const group = await Group.findById(data.recipientId).select('members');
            if (group && group.members) {
                group.members.forEach(memberId => {
                    // Only emit if the member is online (has a socket connected to their user ID room)
                    if (onlineUsers.has(memberId.toString())) {
                        io.to(memberId.toString()).emit('update_conversations');
                    }
                });
            }
        }

    } catch (error) {
        console.error('Error saving/broadcasting message:', error);
        socket.emit('message_error', { clientTempId: data.clientTempId, error: 'Failed to send message.' });
    }
  });

  // Typing Indicator Events
  socket.on('typing', (data) => {
    if (data.chatType === 'individual') {
        // Here, `data.recipientId` should be the ID of the other user in the individual chat
        socket.to(data.recipientId).emit('typing', { chatId: data.senderId, username: data.senderUsername });
    } else if (data.chatType === 'group') {
        socket.to(data.chatId).emit('typing', { chatId: data.chatId, username: data.senderUsername });
    }
  });

  socket.on('stopped_typing', (data) => {
    if (data.chatType === 'individual') {
        socket.to(data.recipientId).emit('stopped_typing', { chatId: data.senderId, username: data.senderUsername });
    } else if (data.chatType === 'group') {
        socket.to(data.chatId).emit('stopped_typing', { chatId: data.chatId, username: data.senderUsername });
    }
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
    if (userId && onlineUsers.has(userId)) {
      onlineUsers.get(userId).delete(socket.id);

      if (onlineUsers.get(userId).size === 0) {
        onlineUsers.delete(userId);
        console.log(`User ${userId} is now offline.`);
        io.emit('user_status_change', { userId: userId, isOnline: false });
      } else {
        console.log(`User ${userId} still has ${onlineUsers.get(userId).size} connections open.`);
      }
    }
  });

});

// Removed the separate populateMessageForClient helper function
// as the population is now done directly within the send_message handler
// for better clarity and to ensure a plain object is returned.

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));