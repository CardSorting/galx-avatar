'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { useNotificationStore } from '@/lib/stores';
import { UserAvatar } from './UserAvatar';
import { formatDistanceToNow } from 'date-fns';

export const NotificationBell: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  const { 
    notifications, 
    unreadCount, 
    markAsRead, 
    markAllAsRead 
  } = useNotificationStore();

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotificationClick = (id: string) => {
    markAsRead(id);
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'like':
        return '❤️';
      case 'comment':
        return '💬';
      case 'new_follower':
        return '👤';
      case 'mention':
        return '@';
      case 'featured':
        return '⭐';
      default:
        return '🔔';
    }
  };

  const getNotificationMessage = (notification: typeof notifications[0]) => {
    const actorName = notification.actor?.display_name || notification.actor?.username || 'Someone';
    
    switch (notification.type) {
      case 'like':
        return <><strong>{actorName}</strong> liked your avatar</>;
      case 'comment':
        return <><strong>{actorName}</strong> commented on your avatar</>;
      case 'new_follower':
        return <><strong>{actorName}</strong> started following you</>;
      case 'mention':
        return <><strong>{actorName}</strong> mentioned you</>;
      case 'featured':
        return <>Your avatar was featured! 🎉</>;
      default:
        return notification.message || 'New notification';
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <motion.button
        onClick={() => setIsOpen(!isOpen)}
        whileTap={{ scale: 0.95 }}
        className={`
          relative p-2 rounded-lg
          ${isOpen ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-white'}
          transition-colors
        `}
      >
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
        </svg>

        {/* Unread badge */}
        <AnimatePresence>
          {unreadCount > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              className={`
                absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px]
                flex items-center justify-center
                bg-red-500 text-white text-[10px] font-bold
                rounded-full px-1
              `}
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>

      {/* Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className={`
              absolute right-0 top-full mt-2 w-80 max-h-[70vh]
              bg-surface-50 border border-white/10 rounded-xl
              shadow-2xl overflow-hidden z-50
            `}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <h3 className="font-semibold text-white">Notifications</h3>
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-xs text-accent hover:text-accent-400 transition-colors"
                >
                  Mark all as read
                </button>
              )}
            </div>

            {/* Notifications list */}
            <div className="overflow-y-auto max-h-[400px] custom-scrollbar">
              {notifications.length === 0 ? (
                <div className="py-12 text-center text-slate-500">
                  <svg className="w-12 h-12 mx-auto mb-3 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                  </svg>
                  <p className="text-sm">No notifications yet</p>
                </div>
              ) : (
                notifications.slice(0, 20).map((notification) => (
                  <motion.div
                    key={notification.id}
                    onClick={() => handleNotificationClick(notification.id)}
                    className={`
                      flex items-start gap-3 p-4 cursor-pointer
                      ${notification.read ? 'bg-transparent' : 'bg-accent/5'}
                      hover:bg-white/5 transition-colors
                      border-b border-white/5 last:border-0
                    `}
                  >
                    {/* Actor avatar or icon */}
                    {notification.actor ? (
                      <UserAvatar
                        src={notification.actor.avatar_url}
                        username={notification.actor.username}
                        size="sm"
                      />
                    ) : (
                      <span className="w-8 h-8 flex items-center justify-center bg-surface-200 rounded-full text-sm">
                        {getNotificationIcon(notification.type)}
                      </span>
                    )}

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-slate-300">
                        {getNotificationMessage(notification)}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                      </p>
                    </div>

                    {/* Unread indicator */}
                    {!notification.read && (
                      <span className="w-2 h-2 rounded-full bg-accent flex-shrink-0 mt-2" />
                    )}
                  </motion.div>
                ))
              )}
            </div>

            {/* Footer */}
            {notifications.length > 0 && (
              <Link
                href="/notifications"
                onClick={() => setIsOpen(false)}
                className="block p-3 text-center text-sm text-accent hover:bg-white/5 border-t border-white/10 transition-colors"
              >
                View all notifications
              </Link>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

