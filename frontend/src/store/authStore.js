import { create } from 'zustand';

const useAuthStore = create((set, get) => ({
  user: null,
  accessToken: null,
  isAuthenticated: false,
  isInitializing: true, // true until we've checked for an existing session on app load

  setAuth: (user, accessToken) =>
    set({ user, accessToken, isAuthenticated: true, isInitializing: false }),

  setAccessToken: (accessToken) => set({ accessToken }),

  setUser: (user) => set({ user }),

  logout: () => set({ user: null, accessToken: null, isAuthenticated: false }),

  finishInitializing: () => set({ isInitializing: false }),

  hasRole: (...roles) => roles.includes(get().user?.role),
}));

export default useAuthStore;