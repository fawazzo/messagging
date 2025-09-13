// client/src/hooks/useSocketEvents.jsx
import { useEffect, useCallback } from 'react';
import api from '../api';
import io from 'socket.io-client';

// Assuming `socket` is still the global singleton
const socket = io('http://localhost:3001', {
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
});

// This hook manages all global Socket.IO listeners and their cleanup
const useSocketEvents = (
  user,
  selectedChatRef, // Ref for selected chat (to check if message is for active chat)
  setMessages,     // State setter for messages (from useChatLogic)
  setTypingUsers,  // State setter for typing users (from useChatLogic)
  setOnlineUserIds, // State setter for online users (from DashboardPage)
  fetchConversations // Callback to refresh conversations (from useConversationsLogic)
) => {

  // Handles incoming messages from Socket.IO
  const handleReceiveMessage = useCallback((messageData) => {
    console.log('Socket message received:', messageData);

    const currentChat = selectedChatRef.current; // Get the currently selected chat from ref for latest value
    const userLoggedIn = user; // Get the logged-in user from outer scope

    if (!userLoggedIn || !userLoggedIn._id) {
        console.warn('handleReceiveMessage called without a logged-in user. Ignoring message:', messageData);
        return;
    }

    // Determine if the incoming message belongs to the currently active chat window
    const isMessageForSelectedChat =
      currentChat &&
      ( (messageData.chatType === 'individual' &&
          ((String(messageData.sender._id) === String(userLoggedIn._id) && String(messageData.receiver._id) === String(currentChat._id)) ||
           (String(messageData.sender._id) === String(currentChat._id) && String(messageData.receiver._id) === String(userLoggedIn._id))) ) ||
        (messageData.chatType === 'group' && messageData.group && String(messageData.group._id) === String(currentChat._id))
      );

    if (isMessageForSelectedChat) {
      setMessages((prevMessages) => {
        console.log('Processing message (DB ID:', messageData._id, ') Current messages state count:', prevMessages.length);

        // IMPORTANT: First check if this specific, confirmed message (by its DB _id) already exists.
        const permanentMsgAlreadyInState = prevMessages.some(msg => String(msg._id) === String(messageData._id));

        if (permanentMsgAlreadyInState) {
          console.log('Confirmed message with ID', messageData._id, 'ALREADY EXISTS. Not adding.');
          return prevMessages; // No change needed
        }

        let newMessages = [...prevMessages];

        // Now, if it's our own message AND it has a temporary ID, attempt to replace the optimistic one.
        if (String(messageData.sender._id) === String(userLoggedIn._id) && messageData.clientTempId) {
          const tempMsgIndex = newMessages.findIndex(
            (msg) => msg.isTemp && msg.clientTempId === messageData.clientTempId
          );

          if (tempMsgIndex !== -1) {
            // Replace the temporary message with the confirmed one from the server.
            newMessages[tempMsgIndex] = {
              ...messageData,
              isTemp: false,
              clientTempId: undefined
            };
            console.log('Replaced optimistic message (temp ID:', messageData.clientTempId, ') with confirmed message (DB ID:', messageData._id, ').');
            return newMessages;
          } else {
            // Confirmed message for sender arrived but no matching temporary message found to replace.
            console.warn('Sender confirmed message received but no matching temporary message found to replace (Client Temp ID:', messageData.clientTempId, '). Adding as a new confirmed message.');
            newMessages.push({ ...messageData, isTemp: false, clientTempId: undefined });
            return newMessages;
          }
        }
        // If we reach here, it means it's a new message from another user (or un-matched sender message).
        else {
          console.log('Adding new confirmed message (DB ID:', messageData._id, ') from other user or un-matched sender message.');
          newMessages.push({ ...messageData, isTemp: false, clientTempId: undefined });
          return newMessages;
        }
      });
    } else {
      console.log('Received message (DB ID:', messageData._id, ') is not for the currently selected chat. Not adding to active messages list.');
    }

    fetchConversations(); // Always refetch conversations to update badges/last message/last activity.
  }, [user, selectedChatRef, setMessages, fetchConversations]); // Dependencies for this useCallback


  // Main effect to set up all global socket listeners and cleanup
  useEffect(() => {
    if (user && user._id) { // Only set up if user is logged in
      if (!socket.connected) {
        socket.connect();
      }
      console.log('Emitting join_chat for:', user._id);
      socket.emit('join_chat', user._id); // Identify user to the backend socket server

      // --- Online Status Listener ---
      const handleUserStatusChange = ({ userId: statusUserId, isOnline }) => {
        setOnlineUserIds(prev => {
          const newSet = new Set(prev);
          if (isOnline) { newSet.add(statusUserId); } else { newSet.delete(statusUserId); }
          console.log(`User ${statusUserId} is now ${isOnline ? 'online' : 'offline'}. Current online users count: ${newSet.size}`);
          return newSet;
        });
      };
      socket.on('user_status_change', handleUserStatusChange);

      // --- Initial Online Users Fetch (REST API) ---
      const fetchInitialOnlineUsers = async () => {
        try {
          const { data } = await api.get('/users/online-status');
          setOnlineUserIds(new Set(data.onlineUserIds));
          console.log('Initial online users fetched:', data.onlineUserIds);
        } catch (err) {
          console.error('Failed to fetch initial online users:', err);
        }
      };
      fetchInitialOnlineUsers(); // Call it immediately on effect run

      // --- Typing Indicator Listeners ---
      const handleTypingSocketEvent = ({ chatId, username }) => {
        setTypingUsers(prev => {
          const newTyping = { ...prev };
          if (!newTyping[chatId]) { newTyping[chatId] = {}; }
          if (user && username !== user.username) { newTyping[chatId][username] = true; } // Don't show own typing
          return newTyping;
        });
      };
      socket.on('typing', handleTypingSocketEvent);

      const handleStoppedTypingSocketEvent = ({ chatId, username }) => {
        setTypingUsers(prev => {
          const newTyping = { ...prev };
          if (newTyping[chatId] && user && username !== user.username) {
            delete newTyping[chatId][username];
            if (Object.keys(newTyping[chatId]).length === 0) { delete newTyping[chatId]; }
          }
          return newTyping;
        });
      };
      socket.on('stopped_typing', handleStoppedTypingSocketEvent);

      // --- Message & Conversation Update Listeners ---
      socket.on('receive_message', handleReceiveMessage); // Use the useCallback version
      const handleUpdateConversations = () => {
        console.log('Received update_conversations event, refetching...');
        fetchConversations();
      };
      socket.on('update_conversations', handleUpdateConversations);

      // --- Error Listener for messages (Optional but Recommended) ---
      // Listen for errors when message sending/saving fails on the backend
      const handleMessageError = ({ clientTempId, error }) => {
        console.error(`Error sending message (clientTempId: ${clientTempId}):`, error);
        setMessages(prevMessages => prevMessages.map(msg =>
          msg.isTemp && msg.clientTempId === clientTempId
            ? { ...msg, isTemp: false, failed: true, error: error } // Mark message as failed in UI
            : msg
        ));
      };
      socket.on('message_error', handleMessageError);


      // Cleanup function for this useEffect:
      return () => {
        console.log('Cleaning up global socket listeners...');
        socket.off('user_status_change', handleUserStatusChange);
        socket.off('typing', handleTypingSocketEvent);
        socket.off('stopped_typing', handleStoppedTypingSocketEvent);
        socket.off('receive_message', handleReceiveMessage);
        socket.off('update_conversations', handleUpdateConversations);
        socket.off('message_error', handleMessageError);

        if (user && user._id && socket.connected) {
          socket.emit('leave_chat', user._id); // Inform backend user is explicitly leaving
        }
      };
    } else {
        // If user is not logged in or logs out, ensure socket is disconnected.
        if (socket.connected) {
            console.log('User logged out, disconnecting socket.');
            socket.disconnect();
        }
    }
  }, [user, fetchConversations, handleReceiveMessage, setTypingUsers, setOnlineUserIds, setMessages]);
};

export default useSocketEvents;