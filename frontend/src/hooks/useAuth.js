import { useEffect } from 'react';
import axiosInstance from '../api/axiosInstance';
import useAuthStore from '../store/authStore';

/**
 * Called once at app root (App.jsx). Attempts a silent token refresh using
 * the httpOnly refresh cookie — this is how a logged-in user stays logged
 * in across page refreshes/new tabs despite the access token living only
 * in memory (Part 12 §6).
 */
export const useAuthInit = () => {
  const setAuth = useAuthStore((s) => s.setAuth);
  const finishInitializing = useAuthStore((s) => s.finishInitializing);

  useEffect(() => {
    const initAuth = async () => {
      try {
        const { data } = await axiosInstance.post('/auth/refresh-token');
        setAuth(data.data.user, data.data.accessToken);
      } catch (err) {
        // No valid refresh cookie present — genuinely logged out, not an error to surface
        finishInitializing();
      }
    };
    initAuth();
  }, []);
};

export const useAuth = () => {
  const { user, isAuthenticated, hasRole } = useAuthStore();
  return { user, isAuthenticated, hasRole };
};