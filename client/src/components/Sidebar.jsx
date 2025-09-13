// client/src/components/Sidebar.jsx
import React from 'react';
import UserSearch from './UserSearch';
import ConversationList from './ConversationList';

function Sidebar({
  conversations, loadingConversations, conversationsError,
  onSelectConversation, selectedChatId, currentUser, onlineUserIds,
  onUserSelect, // from UserSearch
  onCreateGroupClick // to open modal
}) {
  return (
    <aside className="w-80 min-w-[280px] border-r border-gray-200 p-5 flex flex-col bg-gray-50 shadow-inner flex-shrink-0 overflow-y-auto">
      <h3 className="text-xl font-semibold text-blue-600 pb-1 border-b-2 border-gray-200 mb-4">Recent Chats</h3>
      {loadingConversations ? (
        <p className="text-center p-4 text-blue-500 font-bold">Loading conversations...</p>
      ) : conversationsError ? (
        <p className="text-center p-4 text-red-600 font-bold">{conversationsError}</p>
      ) : (
        <ConversationList
          conversations={conversations}
          onSelectConversation={onSelectConversation}
          selectedChatId={selectedChatId}
          currentUser={currentUser}
          onlineUserIds={onlineUserIds}
        />
      )}

      <h3 className="text-xl font-semibold text-blue-600 pt-5 border-t border-dashed border-gray-300 mt-6 mb-4">Find Users</h3>
      <UserSearch onUserSelect={onUserSelect} />

      <button
        onClick={onCreateGroupClick}
        className="w-full bg-green-500 hover:bg-green-600 text-white py-2.5 rounded-md text-lg font-semibold mt-4 transition-colors duration-200"
      >
        Create New Group
      </button>
    </aside>
  );
}

export default Sidebar;