'use client';

import { create } from 'zustand';

type ModalType = 
  | 'auth'
  | 'avatar-detail'
  | 'share'
  | 'upgrade'
  | 'confirm-delete'
  | 'create-collection'
  | 'command-palette'
  | null;

interface UIState {
  // Modal state
  activeModal: ModalType;
  modalData: Record<string, unknown>;
  
  // Sidebar state
  isSidebarOpen: boolean;
  isSidebarCollapsed: boolean;
  
  // Theme (for future use)
  theme: 'dark' | 'light' | 'system';
  
  // Toast queue
  toasts: Array<{
    id: string;
    type: 'success' | 'error' | 'info' | 'warning';
    message: string;
    duration?: number;
  }>;
  
  // Actions
  openModal: (type: ModalType, data?: Record<string, unknown>) => void;
  closeModal: () => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setTheme: (theme: 'dark' | 'light' | 'system') => void;
  addToast: (toast: Omit<UIState['toasts'][0], 'id'>) => void;
  removeToast: (id: string) => void;
}

export const useUIStore = create<UIState>((set) => ({
  activeModal: null,
  modalData: {},
  isSidebarOpen: true,
  isSidebarCollapsed: false,
  theme: 'dark',
  toasts: [],

  openModal: (type, data = {}) => set({
    activeModal: type,
    modalData: data,
  }),

  closeModal: () => set({
    activeModal: null,
    modalData: {},
  }),

  toggleSidebar: () => set((state) => ({
    isSidebarOpen: !state.isSidebarOpen,
  })),

  setSidebarCollapsed: (collapsed) => set({
    isSidebarCollapsed: collapsed,
  }),

  setTheme: (theme) => set({ theme }),

  addToast: (toast) => set((state) => ({
    toasts: [
      ...state.toasts,
      { ...toast, id: `toast-${Date.now()}-${Math.random().toString(36).substr(2, 9)}` },
    ],
  })),

  removeToast: (id) => set((state) => ({
    toasts: state.toasts.filter((t) => t.id !== id),
  })),
}));

// Convenience hook for modals
export const useModal = () => {
  const { activeModal, modalData, openModal, closeModal } = useUIStore();
  return { activeModal, modalData, openModal, closeModal };
};

// Convenience hook for toasts
export const useToast = () => {
  const { addToast, removeToast } = useUIStore();
  
  return {
    success: (message: string, duration = 4000) => 
      addToast({ type: 'success', message, duration }),
    error: (message: string, duration = 6000) => 
      addToast({ type: 'error', message, duration }),
    info: (message: string, duration = 4000) => 
      addToast({ type: 'info', message, duration }),
    warning: (message: string, duration = 5000) => 
      addToast({ type: 'warning', message, duration }),
    dismiss: removeToast,
  };
};

