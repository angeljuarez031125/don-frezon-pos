import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import authService from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  /**
   * Initialize auth state from sessionStorage on mount.
   */
  useEffect(() => {
    const initAuth = async () => {
      const token = sessionStorage.getItem('accessToken');
      const storedUser = sessionStorage.getItem('user');

      if (token && storedUser) {
        try {
          setUser(JSON.parse(storedUser));
          // Verify token is still valid
          const response = await authService.getProfile();
          setUser(response.data);
          sessionStorage.setItem('user', JSON.stringify(response.data));
        } catch (error) {
          // Token expired or invalid — try refresh
          try {
            const refreshResponse = await authService.refreshToken();
            const { accessToken, user: refreshedUser } = refreshResponse.data;
            sessionStorage.setItem('accessToken', accessToken);
            sessionStorage.setItem('user', JSON.stringify(refreshedUser));
            setUser(refreshedUser);
          } catch {
            // Refresh also failed — clear auth
            sessionStorage.removeItem('accessToken');
            sessionStorage.removeItem('user');
            setUser(null);
          }
        }
      }

      setLoading(false);
    };

    initAuth();
  }, []);

  /**
   * Login with email and password.
   */
  const login = useCallback(async (email, password) => {
    const response = await authService.login(email, password);
    const { accessToken, user: userData } = response.data;

    sessionStorage.setItem('accessToken', accessToken);
    sessionStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);

    return userData;
  }, []);

  /**
   * Logout and clear all auth state.
   */
  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      // Continue with local cleanup even if API call fails
    }

    sessionStorage.removeItem('accessToken');
    sessionStorage.removeItem('user');
    setUser(null);
  }, []);

  /**
   * Check if user has a specific role.
   */
  const hasRole = useCallback(
    (...roles) => {
      if (!user) return false;
      return roles.includes(user.rol);
    },
    [user]
  );

  const value = {
    user,
    loading,
    isAuthenticated: !!user,
    login,
    logout,
    hasRole,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
