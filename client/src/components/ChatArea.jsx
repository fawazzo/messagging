// client/src/components/ChatArea.jsx
import React from 'react';
import MessageList from './MessageList';
import MessageInput from './MessageInput';

function ChatArea({
  selectedChat,
  messages, loadingMessages, messagesError,
  currentUser,
  typingStatus,
  onlineUserIds, // Passed down for online dot
  handleSendMessage, onTyping // for MessageInput
}) {
  const currentChatDisplayName = selectedChat
    ? selectedChat.chatType === 'group'
      ? `Group: ${selectedChat.name}`
      : `Chat with ${selectedChat.name} (@${selectedChat.username})`
    : 'No Chat Selected';

  return (
    <main className="flex flex-col flex-grow p-5 bg-gray-100">
      {selectedChat ? (
        <>
          <h2 className="text-xl font-semibold text-blue-600 text-center pb-2 border-b-2 border-gray-300 mb-5 flex-shrink-0">
            {currentChatDisplayName}
            {/* Online status dot for individual chats */}
            {selectedChat.chatType === 'individual' && (
                <span className={`ml-2 inline-block w-3 h-3 rounded-full ${onlineUserIds.has(selectedChat._id) ? 'bg-green-500' : 'bg-gray-400'}`}></span>
            )}
            {/* Typing status display */}
            {typingStatus && (
              <span className="block text-sm text-gray-500 mt-1">
                {typingStatus}
              </span>
            )}
          </h2>
          {/* Message display area */}
          {loadingMessages ? (
            <p className="text-center p-4 text-blue-500 font-bold">Loading messages...</p>
          ) : messagesError ? (
            <p className="text-center p-4 text-red-600 font-bold">{messagesError}</p>
          ) : (
            <MessageList messages={messages} currentUser={currentUser} selectedChatType={selectedChat.chatType} />
          )}
          {/* Message input component */}
          <MessageInput onSendMessage={handleSendMessage} onTyping={onTyping} />
        </>
      ) : (
        <p className="text-center text-gray-600 flex-grow flex items-center justify-center text-lg p-5">
          Select a user or group to start chatting.
        </p>
      )}
    </main>
  );
}

export default ChatArea;