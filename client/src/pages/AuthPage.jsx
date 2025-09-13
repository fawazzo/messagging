import React, { useState } from 'react';
import AuthForm from '../components/AuthForm';
import api from '../api';
import useAuth from '../hooks/useAuth';
import { useNavigate } from 'react-router-dom';

function AuthPage() {
  const [isLogin, setIsLogin] = useState(true);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleAuthSubmit = async (formData) => {
    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/register';
      const { data } = await api.post(endpoint, formData);
      login(data);
      navigate('/dashboard');
    } catch (error) {
      console.error('Authentication failed:', error);
      throw error;
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-5">
      <AuthForm onSubmit={handleAuthSubmit} type={isLogin ? 'login' : 'signup'} />
      <p className="mt-6 text-gray-600 text-lg">
        {isLogin ? "Don't have an account?" : "Already have an account?"}{' '}
        <span
          onClick={() => setIsLogin(!isLogin)}
          className="text-blue-600 font-bold cursor-pointer hover:text-blue-700 hover:underline transition-colors duration-200"
        >
          {isLogin ? 'Sign Up' : 'Login'}
        </span>
      </p>
    </div>
  );
}

export default AuthPage;