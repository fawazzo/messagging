import React from 'react';
import { UserCircleIcon, UsersIcon } from '@heroicons/react/24/outline';
import { motion } from 'framer-motion';

function ConversationList({ conversations, onSelectConversation, selectedChatId, currentUser, onlineUserIds }) {
  return (
    <div className="h-[calc(100vh-260px)] overflow-y-auto"> {/* Fixed height with overflow */}
      <div className="space-y-1 pr-2"> {/* Added padding to prevent scrollbar overlap */}
        {conversations.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-8 text-gray-500"
          >
            No conversations yet. Start a new chat!
          </motion.div>
        ) : (
          conversations.map((conv) => (
            <motion.div
              key={conv._id}
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              className={`flex items-center p-3 rounded-lg cursor-pointer transition-colors ${
                String(selectedChatId) === String(conv._id) 
                  ? 'bg-blue-100' 
                  : 'hover:bg-gray-100'
              }`}
              onClick={() => onSelectConversation(conv)}
            >
              <div className="flex-shrink-0 mr-3 relative">
                {conv.chatType === 'individual' ? (
                  <>
                    <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold">
                      {conv.name[0].toUpperCase()}
                    </div>
                    {String(currentUser._id) !== String(conv._id) && (
                      <span className={`absolute bottom-0 right-0 block h-3 w-3 rounded-full ring-2 ring-white ${
                        onlineUserIds.has(conv._id) ? 'bg-green-500' : 'bg-gray-400'
                      }`}></span>
                    )}
                  </>
                ) : (
                  <div className="w-10 h-10 bg-purple-500 rounded-full flex items-center justify-center text-white font-bold">
                    {conv.name[0].toUpperCase()}
                  </div>
                )}
              </div>

              <div className="flex-grow min-w-0">
                <div className="flex justify-between items-baseline">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {conv.chatType === 'individual' ? conv.name : conv.name}
                  </p>
                  {conv.lastMessageAt && (
                    <span className="text-xs text-gray-500 whitespace-nowrap ml-2">
                      {new Date(conv.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 truncate">
                  {conv.lastMessageContent ? (
                    <>
                      {conv.isLastMessageSentByMe && 'You: '}
                      {conv.lastMessageContent}
                    </>
                  ) : (
                    'No messages yet'
                  )}
                </p>
              </div>

              {conv.unreadCount > 0 && (
                <span className="ml-2 bg-blue-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                  {conv.unreadCount}
                </span>
              )}
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}

export default ConversationList;