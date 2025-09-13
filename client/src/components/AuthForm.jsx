import React, { useState } from 'react';

function AuthForm({ onSubmit, type }) {
  const [username, setUsername] = useState('');
  const [name, setName] = useState(''); // Only for signup
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(''); // Clear previous errors

    if (!username || !password || (type === 'signup' && !name)) {
      return setError('Please fill in all fields.');
    }

    onSubmit({ username, name, password })
      .catch(err => {
        setError(err.response?.data?.message || 'An error occurred.');
      });
  };

  return (
    // Replaced 'auth-form' with Tailwind classes
    <form className="bg-white p-8 sm:p-10 rounded-xl shadow-2xl w-full max-w-md text-center box-border" onSubmit={handleSubmit}>
      {/* Replaced h2 with Tailwind classes */}
      <h2 className="text-3xl font-semibold text-gray-800 mb-6">{type === 'login' ? 'Login' : 'Sign Up'}</h2>
      {/* Replaced 'error-message' with Tailwind classes */}
      {error && <p className="text-red-600 mb-4 text-sm font-medium bg-red-50 border border-red-200 p-3 rounded-md">{error}</p>}
      
      {/* Replaced 'form-group' with Tailwind classes */}
      <div className="mb-5 text-left">
        <label htmlFor="username" className="block mb-2 font-semibold text-gray-700 text-base">Username:</label>
        <input
          type="text"
          id="username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          required
          // Input styling with Tailwind classes
          className="w-full px-4 py-3 border border-gray-300 rounded-lg text-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
        />
      </div>
      {type === 'signup' && (
        <div className="mb-5 text-left">
          <label htmlFor="name" className="block mb-2 font-semibold text-gray-700 text-base">Name:</label>
          <input
            type="text"
            id="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            // Input styling with Tailwind classes
            className="w-full px-4 py-3 border border-gray-300 rounded-lg text-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
          />
        </div>
      )}
      <div className="mb-5 text-left">
        <label htmlFor="password" className="block mb-2 font-semibold text-gray-700 text-base">Password:</label>
        <input
          type="password"
          id="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          // Input styling with Tailwind classes
          className="w-full px-4 py-3 border border-gray-300 rounded-lg text-lg focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition-all duration-200"
        />
      </div>
      {/* Button styling with Tailwind classes */}
      <button
        type="submit"
        className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg text-xl font-bold w-full mt-4 transition-colors duration-200 transform hover:-translate-y-0.5"
      >
        {type === 'login' ? 'Login' : 'Sign Up'}
      </button>
    </form>
  );
}

export default AuthForm;