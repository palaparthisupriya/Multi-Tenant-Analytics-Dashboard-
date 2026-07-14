import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiClient } from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [workspaces, setWorkspaces] = useState([]);
  const [activeWorkspace, setActiveWorkspace] = useState(null);
  const [error, setError] = useState(null);

  // Fetch workspaces
  const fetchWorkspaces = async () => {
    try {
      const res = await apiClient.get('/api/workspaces/');
      setWorkspaces(res.data);
      
      // Auto-set active workspace from storage or take first one
      const storedSlug = localStorage.getItem('insightflow_active_slug');
      if (res.data.length > 0) {
        const found = res.data.find(w => w.slug === storedSlug);
        if (found) {
          setActiveWorkspace(found);
        } else {
          setActiveWorkspace(res.data[0]);
          localStorage.setItem('insightflow_active_slug', res.data[0].slug);
        }
      } else {
        setActiveWorkspace(null);
      }
    } catch (err) {
      console.error("Error fetching workspaces", err);
    }
  };

  // Fetch current user session
  const fetchUser = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiClient.get('/api/auth/me/');
      setUser(res.data);
      await fetchWorkspaces();
    } catch (err) {
      // Unauthenticated
      setUser(null);
      setWorkspaces([]);
      setActiveWorkspace(null);
    } finally {
      setIsLoading(false);
    }
  };

  // Exchanging OAuth code
  const loginWithProvider = async (provider, code) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiClient.post(`/api/auth/${provider}/`, { code });
      setUser(res.data);
      await fetchWorkspaces();
      return res.data;
    } catch (err) {
      const msg = err.response?.data?.error || `Failed to login via ${provider}`;
      setError(msg);
      throw new Error(msg);
    } finally {
      setIsLoading(false);
    }
  };

  // Logout session
  const logout = async () => {
    setIsLoading(true);
    try {
      await apiClient.post('/api/auth/logout/');
    } catch (err) {
      console.error("Logout API failed", err);
    } finally {
      setUser(null);
      setWorkspaces([]);
      setActiveWorkspace(null);
      localStorage.removeItem('insightflow_active_slug');
      setIsLoading(false);
    }
  };

  // Create new workspace
  const createWorkspace = async (name) => {
    try {
      const res = await apiClient.post('/api/workspaces/', { name });
      const newWs = res.data;
      setWorkspaces(prev => [...prev, newWs]);
      setActiveWorkspace(newWs);
      localStorage.setItem('insightflow_active_slug', newWs.slug);
      return newWs;
    } catch (err) {
      const msg = err.response?.data?.name?.[0] || "Failed to create workspace";
      throw new Error(msg);
    }
  };

  const selectWorkspace = (workspace) => {
    setActiveWorkspace(workspace);
    localStorage.setItem('insightflow_active_slug', workspace.slug);
  };

  useEffect(() => {
    fetchUser();
  }, []);

  return (
    <AuthContext.Provider value={{
      user,
      isLoading,
      workspaces,
      activeWorkspace,
      error,
      loginWithProvider,
      logout,
      fetchUser,
      createWorkspace,
      selectWorkspace,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
