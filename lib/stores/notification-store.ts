'use client';

import { create } from 'zustand';
import type { NotificationWithActor } from '@/types/database';

interface NotificationState {
  notifications: NotificationWithActor[];
  unreadCount: number;
  isLoading: boolean;
  hasMore: boolean;
  
  // Actions
  setNotifications: (notifications: NotificationWithActor[]) => void;
  addNotification: (notification: NotificationWithActor) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  removeNotification: (id: string) => void;
  setLoading: (loading: boolean) => void;
  setHasMore: (hasMore: boolean) => void;
  appendNotifications: (notifications: NotificationWithActor[]) => void;
  clear: () => void;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: true,
  hasMore: true,

  setNotifications: (notifications) => set({
    notifications,
    unreadCount: notifications.filter(n => !n.read).length,
  }),

  addNotification: (notification) => set((state) => ({
    notifications: [notification, ...state.notifications],
    unreadCount: notification.read ? state.unreadCount : state.unreadCount + 1,
  })),

  markAsRead: (id) => set((state) => {
    const notification = state.notifications.find(n => n.id === id);
    if (!notification || notification.read) return state;
    
    return {
      notifications: state.notifications.map(n =>
        n.id === id ? { ...n, read: true } : n
      ),
      unreadCount: Math.max(0, state.unreadCount - 1),
    };
  }),

  markAllAsRead: () => set((state) => ({
    notifications: state.notifications.map(n => ({ ...n, read: true })),
    unreadCount: 0,
  })),

  removeNotification: (id) => set((state) => {
    const notification = state.notifications.find(n => n.id === id);
    return {
      notifications: state.notifications.filter(n => n.id !== id),
      unreadCount: notification && !notification.read
        ? Math.max(0, state.unreadCount - 1)
        : state.unreadCount,
    };
  }),

  setLoading: (isLoading) => set({ isLoading }),
  
  setHasMore: (hasMore) => set({ hasMore }),

  appendNotifications: (notifications) => set((state) => ({
    notifications: [...state.notifications, ...notifications],
    unreadCount: state.unreadCount + notifications.filter(n => !n.read).length,
  })),

  clear: () => set({
    notifications: [],
    unreadCount: 0,
    isLoading: false,
    hasMore: true,
  }),
}));

