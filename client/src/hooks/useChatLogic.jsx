// client/src/hooks/useChatLogic.jsx
import { useState, useEffect, useRef, useCallback } from 'react';
import api from '../api';
import io from 'socket.io-client'; // Need to pass socket instance or import here if it's a global singleton

// Assuming `socket` is still a singleton defined outside of any component/hook for now
// We'll pass it as a prop to this hook from DashboardPage if we make it more contained.
// For now, let's assume it's imported globally.
const socket = io('http://localhost:3001', {
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
});


const useChatLogic = (user, fetchConversations) => {
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [messagesError, setMessagesError] = useState('');
  const [typingUsers, setTypingUsers] = useState({}); // { chatId: { username: true, ... } }

  // Refs for stable access within effects/callbacks
  const selectedChatRef = useRef(selectedChat);
  useEffect(() => { selectedChatRef.current = selectedChat; }, [selectedChat]);
  const messagesRef = useRef(messages);
  useEffect(() => { messagesRef.current = messages; }, [messages]);

  // Handles sending a new message (optimistic update, socket emit, and REST API save)
  const handleSendMessage = useCallback(async (content) => {
    if (!selectedChat || !user || !content.trim()) return;

    const clientTempId = `temp_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    const messageData = {
      senderId: user._id,
      recipientId: selectedChat._id,
      chatType: selectedChat.chatType,
      content: content.trim(),
      clientTempId: clientTempId
    };

    // Optimistically update UI
    const tempMessage = {
      _id: clientTempId,
      sender: { _id: user._id, username: user.username, name: user.name },
      content: content.trim(),
      chatType: selectedChat.chatType,
      timestamp: new Date().toISOString(),
      read: false,
      ...(selectedChat.chatType === 'individual' && { receiver: { _id: selectedChat._id, username: selectedChat.username, name: selectedChat.name } }),
      ...(selectedChat.chatType === 'group' && { group: { _id: selectedChat._id, name: selectedChat.name } }),
      isTemp: true,
      clientTempId: clientTempId
    };

    setMessages((prevMessages) => [...prevMessages, tempMessage]);

    // Send via Socket.IO for real-time delivery and backend processing
    socket.emit('send_message', messageData);

    // No longer making a separate REST API call here to save the message.
    // The backend's socket handler for 'send_message' is expected to save to DB.
    // This simplifies the client, relying on socket for all message sending.
    // If you want a REST fallback for persistence, it should be within the socket handler
    // on the backend, or you re-add the api.post here with robust error handling/cleanup.
    // For now, removing this `api.post` as per your latest code's commented section.
    // If you still want the REST POST:
    /*
    try {
      await api.post('/messages', {
        recipientId: selectedChat._id,
        chatType: selectedChat.chatType,
        content: content.trim()
      });
      console.log('Message saved to DB via REST (from useChatLogic).');
    } catch (err) {
      console.error('Error saving message to DB via REST (from useChatLogic):', err);
      setMessages((prevMessages) => prevMessages.filter(msg => msg._id !== clientTempId));
      // Optionally emit a client-side message failure event or display toast
    }
    */
  }, [selectedChat, user]); // Dependencies: selectedChat, user

  // Handles fetching chat messages history for the selected chat
  const fetchChatMessages = useCallback(async () => {
    // Add a check for user and token before making the API call
    if (!user || !user.token) {
      console.warn('Cannot fetch chat messages: User or token not available.');
      setMessagesError('Authentication required to fetch messages.');
      setMessages([]);
      setLoadingMessages(false);
      return;
    }

    if (selectedChat) {
      setLoadingMessages(true);
      setMessagesError('');

      // Leave any previously joined group room (if current chat is changing from a group)
      // selectedChatRef.current holds the OLD selectedChat state when this effect might run on selectedChat change.
      if (selectedChatRef.current && selectedChatRef.current.chatType === 'group' && String(selectedChatRef.current._id) !== String(selectedChat._id)) {
          socket.emit('leave_group_room', selectedChatRef.current._id);
          console.log(`Left group room: ${selectedChatRef.current.name}`);
      }

      try {
        // Fetch the complete and authoritative message history from the backend REST API.
        const { data } = await api.get(`/messages/${selectedChat._id}?type=${selectedChat.chatType}`);
        setMessages(data); // CRITICAL: REPLACES THE ENTIRE MESSAGE ARRAY with authoritative data

        // If the newly selected chat is a group, join its specific socket room
        if (selectedChat.chatType === 'group') {
          socket.emit('join_group_room', selectedChat._id);
          console.log(`Joined group room: ${selectedChat.name}`);
        }

        // --- NEW: Mark messages as read after fetching them ---
        try {
          const markAsReadResponse = await api.put(`/messages/mark-as-read/${selectedChat._id}?type=${selectedChat.chatType}`);
          console.log('Marked messages as read:', markAsReadResponse.data);
        } catch (markError) {
          console.error('Failed to mark messages as read:', markError);
        }

        fetchConversations(); // Re-fetch conversations to update read status and unread counts in sidebar.
      } catch (err) {
        setMessagesError('Failed to load messages.');
        console.error('Error fetching messages:', err);
      } finally {
        setLoadingMessages(false);
      }
    } else {
      setMessages([]); // Clear messages if no chat is selected (e.g., on initial load)
    }
  }, [selectedChat, user, fetchConversations]); // Dependencies for this useCallback

  // Effect to trigger fetching messages when selectedChat changes
  useEffect(() => {
    fetchChatMessages();
    // Cleanup: Clear typing users for the chat when it changes
    return () => {
      setTypingUsers({});
      // Ensure we leave the group room if the component unmounts or chat changes away from a group
      // This is for the scenario where a group chat was active and then the component unmounts
      // or setSelectedChat(null) is called.
      if (selectedChatRef.current && selectedChatRef.current.chatType === 'group') {
        socket.emit('leave_group_room', selectedChatRef.current._id);
        console.log(`Left group room on unmount/chat change: ${selectedChatRef.current.name}`);
      }
    };
  }, [fetchChatMessages]); // Dependency on the memoized fetchChatMessages


  // This will return all the state and handlers needed by DashboardPage and ChatArea
  return {
    selectedChat, setSelectedChat,
    messages, setMessages,
    loadingMessages, messagesError,
    typingUsers, setTypingUsers, // setTypingUsers is used by useSocketEvents for handling 'typing' events
    handleSendMessage, fetchChatMessages // fetchChatMessages is used internally and for cleanup
  };
};

export default useChatLogic;