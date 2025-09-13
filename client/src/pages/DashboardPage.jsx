import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import useConversationsLogic from '../hooks/useConversationsLogic';
import useChatLogic from '../hooks/useChatLogic';
import useSocketEvents from '../hooks/useSocketEvents';
import Sidebar from '../components/Sidebar';
import ChatArea from '../components/ChatArea';
import GroupForm from '../components/GroupForm';
import { Dialog } from '@headlessui/react';
import { XMarkIcon } from '@heroicons/react/24/outline';

function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [onlineUserIds, setOnlineUserIds] = useState(new Set());

  const {
    conversations, loadingConversations, conversationsError, fetchConversations
  } = useConversationsLogic(user);

  const {
    selectedChat, setSelectedChat,
    messages, setMessages,
    loadingMessages, messagesError,
    typingUsers, setTypingUsers,
    handleSendMessage,
    handleTyping
  } = useChatLogic(user, fetchConversations);

  useSocketEvents(
    user,
    selectedChat,
    setMessages,
    setTypingUsers,
    setOnlineUserIds,
    fetchConversations
  );

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleUserSelect = (selectedUserFromSearch) => {
    const existingConv = conversations.find(
      (conv) => conv.chatType === 'individual' && String(conv._id) === String(selectedUserFromSearch._id)
    );

    setSelectedChat(existingConv || {
      _id: selectedUserFromSearch._id,
      username: selectedUserFromSearch.username,
      name: selectedUserFromSearch.name,
      chatType: 'individual'
    });
  };

  const handleSelectConversation = (conv) => {
    setSelectedChat(conv);
  };

  const getTypingStatus = () => {
    if (!selectedChat || !typingUsers[selectedChat._id]) {
      return '';
    }
    const usersTyping = Object.keys(typingUsers[selectedChat._id]).filter(
        username => user && username !== user.username
    );

    if (usersTyping.length === 0) return '';
    if (usersTyping.length === 1) return `${usersTyping[0]} is typing...`;
    if (usersTyping.length === 2) return `${usersTyping[0]} and ${usersTyping[1]} are typing...`;
    return `${usersTyping.length} users are typing...`;
  };
  const typingStatus = getTypingStatus();

  if (!user) {
    return <div className="text-center p-4 text-blue-500 font-bold">Loading user data...</div>;
  }

  const currentChatDisplayName = selectedChat
    ? selectedChat.chatType === 'group'
      ? `Group: ${selectedChat.name}`
      : `Chat with ${selectedChat.name} (@${selectedChat.username})`
    : 'No Chat Selected';

  return (
    <div className="flex flex-col h-[calc(100vh-40px)] bg-white rounded-xl shadow-2xl overflow-hidden mx-auto my-5 max-w-7xl">
      {/* Enhanced Header with Cool Logout Button */}
      <header className="flex justify-between items-center bg-gradient-to-r from-indigo-600 to-purple-700 text-white p-4 shadow-lg flex-shrink-0">
        <div className="flex items-center space-x-4">
          <div className="w-10 h-10 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center text-white font-bold shadow-md">
            {user.name.charAt(0).toUpperCase()}
          </div>
          
          <div>
            <h1 className="text-xl font-bold">
              Welcome back, <span className="text-yellow-300">{user.name.split(' ')[0]}</span>!
            </h1>
            <p className="text-xs text-blue-100 opacity-80">
              @{user.username} • Ready to connect
            </p>
          </div>
        </div>

        {/* Enhanced Logout Button */}
        <button
          onClick={handleLogout}
          className="relative overflow-hidden group flex items-center space-x-2 bg-transparent hover:bg-white/10 text-white px-4 py-2 rounded-lg border border-white/20 transition-all duration-300"
        >
          <span className="absolute inset-0 bg-gradient-to-r from-transparent to-white/10 group-hover:from-white/10 group-hover:to-transparent opacity-0 group-hover:opacity-100 transition-all duration-500"></span>
          
          <svg 
            xmlns="http://www.w3.org/2000/svg" 
            className="h-5 w-5 group-hover:rotate-180 transition-transform duration-300" 
            fill="none" 
            viewBox="0 0 24 24" 
            stroke="currentColor"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2} 
              d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" 
            />
          </svg>
          
          <span className="relative">
            <span className="block group-hover:-translate-y-full group-hover:opacity-0 transition-all duration-300">Logout</span>
            <span className="absolute left-0 top-0 block translate-y-full opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">Exit</span>
          </span>
        </button>
      </header>

      <div className="flex flex-grow overflow-hidden">
        <Sidebar
          conversations={conversations}
          loadingConversations={loadingConversations}
          conversationsError={conversationsError}
          onSelectConversation={handleSelectConversation}
          selectedChatId={selectedChat?._id}
          currentUser={user}
          onlineUserIds={onlineUserIds}
          onUserSelect={handleUserSelect}
          onCreateGroupClick={() => setIsGroupModalOpen(true)}
        />

        <ChatArea
          selectedChat={selectedChat}
          messages={messages}
          loadingMessages={loadingMessages}
          messagesError={messagesError}
          currentUser={user}
          typingStatus={typingStatus}
          onlineUserIds={onlineUserIds}
          handleSendMessage={handleSendMessage}
          onTyping={handleTyping}
        />
      </div>

      <Dialog open={isGroupModalOpen} onClose={() => setIsGroupModalOpen(false)} className="relative z-50">
        <div className="fixed inset-0 bg-black/30" aria-hidden="true" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <Dialog.Panel className="relative w-full max-w-lg rounded-lg bg-white p-6 shadow-xl">
            <button
              onClick={() => setIsGroupModalOpen(false)}
              className="absolute top-3 right-3 text-gray-400 hover:text-gray-600"
            >
              <XMarkIcon className="h-6 w-6" />
            </button>
            <Dialog.Title className="text-2xl font-semibold text-gray-800 mb-5 border-b pb-3">Create New Group</Dialog.Title>
            <GroupForm onClose={() => setIsGroupModalOpen(false)} onCreateGroupSuccess={fetchConversations} />
          </Dialog.Panel>
        </div>
      </Dialog>
    </div>
  );
}

export default DashboardPage;