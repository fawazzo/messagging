import React, { useState, useEffect } from 'react';
import api from '../api';
import useAuth from '../hooks/useAuth';
import UserListItem from './UserListItem';
import { XMarkIcon } from '@heroicons/react/24/outline';

function GroupForm({ onClose, onCreateGroupSuccess }) {
  const { user } = useAuth(); // `user` might be null initially if useAuth is still loading

  // Initialize selectedMembers *conditionally* based on `user`
  const [selectedMembers, setSelectedMembers] = useState([]);

  // Use useEffect to add the current user once `user` is available
  useEffect(() => {
    if (user && selectedMembers.length === 0) { // Only add if user is loaded AND list is empty
      setSelectedMembers([user]);
    }
  }, [user, selectedMembers.length]); // Depend on user and list length to avoid re-adding

  const [groupName, setGroupName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [loadingCreate, setLoadingCreate] = useState(false);
  const [error, setError] = useState('');

  // Debounce search input
  useEffect(() => {
    const delayDebounceFn = setTimeout(async () => {
      if (searchQuery.trim()) {
        setLoadingSearch(true);
        setError('');
        try {
          const { data } = await api.get(`/users/search?keyword=${searchQuery.trim()}`);
          // Filter out users already selected AND the current user themselves from search results
          const filteredResults = data.filter(
            (u) => !selectedMembers.some((member) => member._id === u._id) && u._id !== user._id
          );
          setSearchResults(filteredResults);
        } catch (err) {
          setError('Error searching users.');
          console.error('User search error:', err);
        } finally {
          setLoadingSearch(false);
        }
      } else {
        setSearchResults([]);
      }
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchQuery, selectedMembers, user]); // Added user to dependencies

  const handleMemberSelect = (selectedUser) => {
    if (!selectedMembers.some((member) => member._id === selectedUser._id)) {
      setSelectedMembers((prev) => [...prev, selectedUser]);
      setSearchQuery('');
      setSearchResults([]);
    }
  };

  const handleRemoveMember = (memberToRemoveId) => {
    if (memberToRemoveId === user._id) {
        setError("You cannot remove yourself from the group creation.");
        setTimeout(() => setError(''), 3000);
        return;
    }
    setSelectedMembers((prev) => prev.filter((member) => member._id !== memberToRemoveId));
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    setError('');

    if (!groupName.trim()) {
      return setError('Group name cannot be empty.');
    }
    // Now selectedMembers will always contain the user, so check for at least 2 members.
    if (selectedMembers.length < 2) {
      return setError('A group must have at least one other member besides yourself.');
    }

    setLoadingCreate(true);
    try {
      const memberIds = selectedMembers.map((m) => m._id);
      const { data } = await api.post('/groups', {
        name: groupName.trim(),
        members: memberIds,
      });

      console.log('Group created:', data);
      onCreateGroupSuccess();
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create group.');
      console.error('Group creation error:', err);
    } finally {
      setLoadingCreate(false);
    }
  };

  // Render nothing or a loading state if user is not yet loaded
  if (!user) {
    return <div className="text-center text-blue-500">Loading user data...</div>;
  }

  return (
    <form onSubmit={handleCreateGroup} className="flex flex-col space-y-4">
      {error && <p className="text-red-600 text-sm font-medium bg-red-50 border border-red-200 p-3 rounded-md">{error}</p>}

      <div>
        <label htmlFor="groupName" className="block text-gray-700 text-sm font-semibold mb-2">Group Name:</label>
        <input
          type="text"
          id="groupName"
          value={groupName}
          onChange={(e) => setGroupName(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="e.g., Team Alpha, Family Chat"
          required
        />
      </div>

      <div>
        <label htmlFor="memberSearch" className="block text-gray-700 text-sm font-semibold mb-2">Add Members:</label>
        <input
          type="text"
          id="memberSearch"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Search users to add..."
        />
        {loadingSearch && <p className="text-blue-500 text-sm mt-2">Searching...</p>}
        <div className="max-h-40 overflow-y-auto border border-gray-200 rounded-md mt-2 shadow-sm">
          {searchResults.length > 0 ? (
            searchResults.map((searchUser) => (
              <UserListItem key={searchUser._id} user={searchUser} onClick={handleMemberSelect} />
            ))
          ) : (
            searchQuery.trim() && !loadingSearch && <p className="text-gray-500 text-center py-2 text-sm">No users found.</p>
          )}
        </div>
      </div>

      <div>
        <h4 className="text-gray-700 text-sm font-semibold mb-2">Selected Members:</h4>
        <div className="flex flex-wrap gap-2 p-2 border border-gray-300 rounded-md min-h-[50px]">
          {selectedMembers.length === 0 && <p className="text-gray-500 text-sm">No members selected.</p>} {/* Show this if no members */}
          {selectedMembers.map((member) => (
            <span key={member._id} className="inline-flex items-center bg-blue-100 text-blue-800 text-sm font-medium px-2.5 py-1 rounded-full">
              {member.name}
              {member._id !== user._id && (
                <button
                  type="button"
                  onClick={() => handleRemoveMember(member._id)}
                  className="ml-2 -mr-0.5 h-4 w-4 text-blue-600 hover:text-blue-800"
                >
                  <XMarkIcon className="h-4 w-4" />
                </button>
              )}
            </span>
          ))}
        </div>
      </div>

      <button
        type="submit"
        className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 px-4 rounded-md transition-colors duration-200 mt-4 disabled:opacity-50 disabled:cursor-not-allowed"
        disabled={loadingCreate}
      >
        {loadingCreate ? 'Creating Group...' : 'Create Group'}
      </button>
    </form>
  );
}

export default GroupForm;