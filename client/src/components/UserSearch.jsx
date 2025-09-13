// client/src/components/UserSearch.jsx
import React, { useState } from 'react';
import api from '../api';
import UserListItem from './UserListItem';
// import './UserSearch.css'; // DELETE THIS IMPORT

function UserSearch({ onUserSelect }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSearch = async () => {
    if (searchQuery.trim() === '') {
      setSearchResults([]);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/users/search?keyword=${searchQuery}`);
      setSearchResults(data);
    } catch (err) {
      setError('Error searching users.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  return (
    // Replaced 'user-search' with Tailwind classes
    <div className="mb-5 flex flex-col">
      <div className="flex items-center mb-2">
        <input
          type="text"
          placeholder="Search users..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyPress={handleKeyPress}
          // Input styling with Tailwind classes
          className="flex-grow px-3 py-2 border border-gray-300 rounded-md text-base focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-200 mr-2"
        />
        <button
          onClick={handleSearch}
          // Button styling with Tailwind classes
          className="bg-green-500 hover:bg-green-600 text-white px-4 py-2 rounded-md text-base transition-colors duration-200"
        >
          Search
        </button>
      </div>
      {loading && <p className="text-center py-2 text-blue-500 text-sm">Searching...</p>}
      {error && <p className="text-center py-2 text-red-600 text-sm">{error}</p>}
      {/* Replaced 'search-results' with Tailwind classes */}
      <div className="mt-2 max-h-56 overflow-y-auto border-t border-gray-200 pt-2 bg-white rounded-md shadow-sm">
        {searchResults.length > 0 ? (
          searchResults.map((user) => (
            <UserListItem key={user._id} user={user} onClick={onUserSelect} />
          ))
        ) : (
          searchQuery.trim() !== '' && !loading && !error && <p className="text-center py-2 text-gray-500 text-sm">No users found.</p>
        )}
      </div>
    </div>
  );
}

export default UserSearch;