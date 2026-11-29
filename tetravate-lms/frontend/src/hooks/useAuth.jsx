import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiService } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [organization, setOrganization] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('tetravate_token');
    if (!token) {
      setLoading(false);
      return;
    }

    apiService
      .getMe()
      .then((res) => {
        if (res.success && res.data) {
          setUser(res.data.user);
          setOrganization(res.data.organization);
        } else {
          localStorage.removeItem('tetravate_token');
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const res = await apiService.login({ email, password });
    if (res.success && res.data) {
      localStorage.setItem('tetravate_token', res.data.token);
      setUser(res.data.user);
      setOrganization(res.data.organization);
    }
    return res;
  };

  const register = async (payload) => {
    const res = await apiService.register(payload);
    if (res.success && res.data) {
      localStorage.setItem('tetravate_token', res.data.token);
      setUser(res.data.user);
      setOrganization(res.data.organization);
    }
    return res;
  };

  const refreshUser = async () => {
    const res = await apiService.getMe();
    if (res.success && res.data) {
      setUser(res.data.user);
      setOrganization(res.data.organization);
    }
    return res;
  };

  const logout = () => {
    localStorage.removeItem('tetravate_token');
    setUser(null);
    setOrganization(null);
  };

  return (
    <AuthContext.Provider value={{ user, organization, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
