import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Profile = ({ setUser }) => {
  const navigate = useNavigate();

  useEffect(() => {
    // Check if we have a session_id in the URL fragment
    const fragment = window.location.hash.substring(1);
    const params = new URLSearchParams(fragment);
    const sessionId = params.get('session_id');

    if (sessionId) {
      handleAuthentication(sessionId);
    } else {
      // No session ID, redirect to login
      navigate('/login');
    }
  }, [navigate]);

  const handleAuthentication = async (sessionId) => {
    try {
      const response = await axios.post(`${API}/auth/profile`, {
        session_id: sessionId
      });

      setUser(response.data.user);
      toast.success(`Welcome, ${response.data.user.name}!`);
      
      // Clear the fragment from URL and redirect to dashboard
      window.history.replaceState({}, document.title, '/dashboard');
      navigate('/dashboard');
    } catch (error) {
      console.error('Authentication error:', error);
      toast.error('Authentication failed. Please try again.');
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600 mx-auto mb-4"></div>
        <p className="text-slate-600 dark:text-slate-400">Authenticating your session...</p>
      </div>
    </div>
  );
};

export default Profile;