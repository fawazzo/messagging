// client/src/hooks/useConversationsLogic.jsx
import { useState, useEffect, useCallback } from 'react';
import api from '../api';

const useConversationsLogic = (user) => {
  const [conversations, setConversations] = useState([]);
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [conversationsError, setConversationsError] = useState('');

  const fetchConversations = useCallback(async () => {
    if (!user || !user._id) return;
    setLoadingConversations(true);
    setConversationsError('');
    try {
      const { data: conversationsData } = await api.get('/messages/conversations');
      setConversations(conversationsData);
    } catch (err) {
      setConversationsError('Failed to load conversations.');
      console.error('Error fetching conversations:', err);
    } finally {
      setLoadingConversations(false);
    }
  }, [user]);

  // Fetch conversations on initial mount/user change
  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  return {
    conversations,
    loadingConversations,
    conversationsError,
    fetchConversations
  };
};

export default useConversationsLogic;