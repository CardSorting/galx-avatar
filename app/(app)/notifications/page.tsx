'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import { useAuth } from '@/components/providers/AuthProvider';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { Button } from '@/components/ui/Button';
import { useNotificationStore } from '@/lib/stores';
import { getSupabaseClient } from '@/lib/supabase/client';
import type { NotificationWithActor, Database } from '@/types/database';

export default function NotificationsPage() {
  const { profile } = useAuth();
  const supabase = getSupabaseClient();
  const { 
    notifications, 
    setNotifications, 
    addNotification,
    markAsRead, 
    markAllAsRead,
    setLoading,
    isLoading,
  } = useNotificationStore();

  // Load notifications
  useEffect(() => {
    const loadNotifications = async () => {
      if (!profile?.id) return;

      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('notifications')
          .select(`
            *,
            actor:profiles!actor_id (
              id,
              username,
              display_name,
              avatar_url
            )
          `)
          .eq('user_id', profile.id)
          .order('created_at', { ascending: false })
          .limit(50);

        if (error) throw error;
        setNotifications((data || []) as NotificationWithActor[]);
      } catch (error) {
        console.error('Failed to load notifications:', error);
      } finally {
        setLoading(false);
      }
    };

    loadNotifications();
  }, [profile?.id, setNotifications, setLoading]); // supabase is a singleton, no need to include in dependencies

  // Subscribe to real-time notifications
  useEffect(() => {
    if (!profile?.id) return;

    const channel = supabase
      .channel('notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${profile.id}`,
        },
        async (payload) => {
          // Fetch the full notification with actor details
          const { data } = await supabase
            .from('notifications')
            .select(`
              *,
              actor:profiles!actor_id (
                id,
                username,
                display_name,
                avatar_url
              )
            `)
            .eq('id', payload.new.id)
            .single();

          if (data) {
            addNotification(data as NotificationWithActor);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [profile?.id, addNotification]); // supabase is a singleton, no need to include in dependencies

  // Mark notification as read
  const handleMarkAsRead = useCallback(async (notificationId: string) => {
    markAsRead(notificationId);
    
    await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', notificationId);
  }, [markAsRead]); // supabase is a singleton, no need to include in dependencies

  // Mark all as read
  const handleMarkAllAsRead = useCallback(async () => {
    if (!profile) return;
    
    markAllAsRead();
    
    await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', profile.id)
      .eq('read', false);
  }, [profile, markAllAsRead]); // supabase is a singleton, no need to include in dependencies

  const getNotificationContent = (notification: NotificationWithActor) => {
    const actorName = notification.actor?.display_name || notification.actor?.username || 'Someone';
    
    switch (notification.type) {
      case 'like':
        return {
          icon: '❤️',
          message: <><strong>{actorName}</strong> liked your avatar</>,
          href: `/explore?avatar=${notification.target_id}`,
        };
      case 'comment':
        return {
          icon: '💬',
          message: <><strong>{actorName}</strong> commented on your avatar</>,
          href: `/explore?avatar=${notification.target_id}`,
        };
      case 'new_follower':
        return {
          icon: '👤',
          message: <><strong>{actorName}</strong> started following you</>,
          href: `/profile/${notification.actor?.username}`,
        };
      case 'mention':
        return {
          icon: '@',
          message: <><strong>{actorName}</strong> mentioned you in a comment</>,
          href: `/explore?avatar=${notification.target_id}`,
        };
      case 'featured':
        return {
          icon: '⭐',
          message: <>Your avatar was featured!</>,
          href: `/explore?avatar=${notification.target_id}`,
        };
      default:
        return {
          icon: '🔔',
          message: notification.message || 'New notification',
          href: '#',
        };
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="max-w-3xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-display font-bold text-white">Notifications</h1>
          {unreadCount > 0 && (
            <p className="text-slate-400 mt-1">{unreadCount} unread</p>
          )}
        </div>
        
        {unreadCount > 0 && (
          <Button
            onClick={handleMarkAllAsRead}
            variant="ghost"
            size="sm"
          >
            Mark all as read
          </Button>
        )}
      </div>

      {/* Notifications list */}
      {isLoading ? (
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex gap-4 p-4">
              <div className="w-10 h-10 rounded-full skeleton" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-3/4 skeleton rounded" />
                <div className="h-3 w-1/4 skeleton rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-surface-100 flex items-center justify-center">
            <span className="text-4xl">🔔</span>
          </div>
          <h3 className="text-xl font-semibold text-white mb-2">No notifications</h3>
          <p className="text-slate-500">When someone interacts with your content, you'll see it here.</p>
        </div>
      ) : (
        <div className="space-y-1">
          {notifications.map((notification, index) => {
            const content = getNotificationContent(notification);
            
            return (
              <motion.a
                key={notification.id}
                href={content.href}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03 }}
                onClick={() => handleMarkAsRead(notification.id)}
                className={`
                  flex items-start gap-4 p-4 rounded-xl
                  ${notification.read ? 'bg-transparent hover:bg-surface-50' : 'bg-accent/5 hover:bg-accent/10'}
                  transition-colors cursor-pointer
                `}
              >
                {/* Actor avatar or icon */}
                {notification.actor ? (
                  <UserAvatar
                    src={notification.actor.avatar_url}
                    username={notification.actor.username}
                    size="md"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-surface-100 flex items-center justify-center text-xl">
                    {content.icon}
                  </div>
                )}

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-300">
                    {content.message}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                  </p>
                </div>

                {/* Unread indicator */}
                {!notification.read && (
                  <span className="w-2 h-2 rounded-full bg-accent flex-shrink-0 mt-2" />
                )}
              </motion.a>
            );
          })}
        </div>
      )}
    </div>
  );
}

