import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import axios from 'axios';
import { Toaster } from './components/ui/sonner';
import { toast } from 'sonner';
import './App.css';

// Components
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import CharacterSheet from './components/CharacterSheet';
import PublicCharacterSheet from './components/PublicCharacterSheet';
import Profile from './components/Profile';
import { ThemeProvider } from './components/ThemeProvider';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Axios configuration
axios.defaults.withCredentials = true;

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const response = await axios.get(`${API}/auth/me`);
      setUser(response.data);
    } catch (error) {
      console.log('Not authenticated');
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await axios.post(`${API}/auth/logout`);
      setUser(null);
      toast.success('Logged out successfully');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-600 mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-slate-400">Loading your adventure...</p>
        </div>
      </div>
    );
  }

  return (
    <ThemeProvider defaultTheme="light" storageKey="dnd-theme">
      <div className="App min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
        <BrowserRouter>
          <Routes>
            {/* Public routes - no authentication required - MUST be first for specificity */}
            <Route 
              path="/character/:id/public" 
              element={<PublicCharacterSheet />} 
            />
            <Route 
              path="/login" 
              element={!user ? <Login setUser={setUser} /> : <Navigate to="/dashboard" />} 
            />
            <Route 
              path="/profile" 
              element={<Profile setUser={setUser} />} 
            />
            
            {/* Protected routes - authentication required - MUST come after more specific routes */}
            <Route 
              path="/dashboard" 
              element={user ? <Dashboard user={user} logout={logout} /> : <Navigate to="/login" />} 
            />
            <Route 
              path="/character/:id" 
              element={user ? <CharacterSheet user={user} logout={logout} /> : <Navigate to="/login" />} 
            />
            
            {/* Default route */}
            <Route 
              path="/" 
              element={user ? <Navigate to="/dashboard" /> : <Navigate to="/login" />} 
            />
          </Routes>
        </BrowserRouter>
        <Toaster />
      </div>
    </ThemeProvider>
  );
}

export default App;