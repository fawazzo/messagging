// client/src/components/UserListItem.jsx
import React from 'react';
// import './UserListItem.css'; // DELETE THIS IMPORT

function UserListItem({ user, onClick }) {
  return (
    // Replaced 'user-list-item' with Tailwind classes
    <div
      className="flex items-center p-3 sm:px-4 sm:py-3 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors duration-150 last:border-b-0"
      onClick={() => onClick(user)}
    >
      {/* Replaced 'user-avatar' with Tailwind classes */}
      <div className="w-10 h-10 bg-blue-500 text-white rounded-full flex items-center justify-center text-lg font-bold mr-4 flex-shrink-0">
        {/* Fallback to username first letter if name is empty */}
        {user.name ? user.name[0].toUpperCase() : user.username[0].toUpperCase()}
      </div>
      {/* Replaced 'user-details' with Tailwind classes */}
      <div className="flex flex-col flex-grow overflow-hidden">
        {/* Replaced 'user-name' with Tailwind classes */}
        <span className="text-base font-semibold text-gray-800 whitespace-nowrap overflow-hidden text-ellipsis">
          {user.name}
        </span>
        {/* Replaced 'user-username' with Tailwind classes */}
        <span className="text-sm text-gray-500 whitespace-nowrap overflow-hidden text-ellipsis mt-0.5">
          @{user.username}
        </span>
      </div>
    </div>
  );
}

export default UserListItem;