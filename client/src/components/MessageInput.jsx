import React, { useState, useEffect, useRef } from 'react';

function MessageInput({ onSendMessage, onTyping }) { // Added onTyping prop
  const [content, setContent] = useState('');
  const [isTyping, setIsTyping] = useState(false); // New state to track typing status
  const typingTimeoutRef = useRef(null); // Ref to hold the timeout ID

  const TYPING_STOP_DELAY = 1000; // 1 second after last keystroke to send stopped_typing

  const handleChange = (e) => {
    const newContent = e.target.value;
    setContent(newContent);

    // Typing indicator logic
    if (onTyping) { // Only if onTyping prop is provided
      if (!isTyping && newContent.length > 0) {
        setIsTyping(true);
        onTyping(true); // Emit 'typing' event
      }

      // Clear any existing timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      // Set a new timeout to send 'stopped_typing' if user pauses
      typingTimeoutRef.current = setTimeout(() => {
        setIsTyping(false);
        onTyping(false); // Emit 'stopped_typing' event
      }, TYPING_STOP_DELAY);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (content.trim()) {
      onSendMessage(content.trim());
      setContent('');
      // After sending, immediately send 'stopped_typing'
      if (onTyping) {
        if (typingTimeoutRef.current) {
          clearTimeout(typingTimeoutRef.current);
        }
        setIsTyping(false);
        onTyping(false);
      }
    }
  };

  // Cleanup on unmount or if onTyping prop changes (unlikely)
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, [onTyping]);

  return (
    <form className="flex mt-auto pt-4 border-t border-gray-200 bg-gray-100 flex-shrink-0" onSubmit={handleSubmit}>
      <input
        type="text"
        value={content}
        onChange={handleChange} // Use handleChange for typing logic
        placeholder="Type a message..."
        className="flex-grow px-4 py-3 border border-gray-300 rounded-full mr-3 text-base focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-200 transition-all duration-200"
      />
      <button
        type="submit"
        className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-full text-base transition-colors duration-200 transform hover:-translate-y-0.5"
      >
        Send
      </button>
    </form>
  );
}

export default MessageInput;