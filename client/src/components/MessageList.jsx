import React, { useEffect, useRef } from 'react';

function MessageList({ messages, currentUser, selectedChatType }) { // Added selectedChatType
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  return (
    <div className="flex flex-col flex-grow overflow-y-auto pr-4 mb-4">
      {messages.map((msg) => (
        <div
          key={msg._id || msg.id}
          className={`flex flex-col mb-2 p-3 rounded-2xl max-w-[80%] shadow-sm break-words ${
            msg.sender._id === currentUser._id
              ? 'bg-green-200 self-end ml-auto' // Sent message (always align right)
              : 'bg-white self-start mr-auto border border-gray-200' // Received message (always align left)
          }`}
        >
          {/* Message Header */}
          <div className="flex justify-between w-full text-xs mb-1">
            {/* Display sender's name/username conditionally */}
            <strong
              className={`${
                msg.sender._id === currentUser._id
                  ? 'text-green-700' // Your name color for sent messages
                  : 'text-gray-800' // Other user's name color for received messages
              } font-semibold`}
            >
              {selectedChatType === 'group' // In group chats, always show actual username/name
                ? msg.sender.username
                : msg.sender._id === currentUser._id // In individual chats, show 'You' or other's username
                  ? 'You'
                  : msg.sender.username
              }
            </strong>
            {/* Timestamp */}
            <span className="text-gray-500">{new Date(msg.timestamp).toLocaleTimeString()}</span>
          </div>
          {/* Message Content */}
          <p className="m-0 text-base leading-snug text-gray-700">{msg.content}</p>
        </div>
      ))}
      <div ref={messagesEndRef} /> {/* For auto-scrolling */}
    </div>
  );
}

export default MessageList;