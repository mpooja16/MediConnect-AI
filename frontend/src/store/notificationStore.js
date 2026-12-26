import { create } from 'zustand';

const useNotificationStore = create((set) => ({
  notifications: [],
  unreadCount: 0,

  setNotifications: (notifications, unreadCount) => set({ notifications, unreadCount }),

  // Called when a real-time 'notification:new' socket event fires (Part 12's useSocket)
  addNotification: (notification) =>
    set((state) => ({
      notifications: [notification, ...state.notifications],
      unreadCount: state.unreadCount + 1,
    })),

  markAsReadLocally: (notificationId) =>
    set((state) => ({
      notifications: state.notifications.map((n) => (n._id === notificationId ? { ...n, isRead: true } : n)),
      unreadCount: Math.max(0, state.unreadCount - 1),
    })),
}));

export default useNotificationStore;