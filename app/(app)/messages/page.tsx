'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import { useAuth } from '@/components/providers/AuthProvider';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { Button } from '@/components/ui/Button';
import { getSupabaseClient } from '@/lib/supabase/client';
import type { ConversationWithParticipant, Message, Profile, Database } from '@/types/database';

type MessageUpdate = Database['public']['Tables']['messages']['Update'];
type MessageInsert = Database['public']['Tables']['messages']['Insert'];

export default function MessagesPage() {
  const { profile } = useAuth();
  const supabase = getSupabaseClient();
  
  const [conversations, setConversations] = useState<ConversationWithParticipant[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<ConversationWithParticipant | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load conversations
  useEffect(() => {
    const loadConversations = async () => {
      if (!profile) return;

      try {
        const { data, error } = await supabase
          .from('conversations')
          .select(`
            *,
            participant_1_profile:profiles!participant_1 (
              id, username, display_name, avatar_url
            ),
            participant_2_profile:profiles!participant_2 (
              id, username, display_name, avatar_url
            )
          `)
          .or(`participant_1.eq.${profile.id},participant_2.eq.${profile.id}`)
          .order('last_message_at', { ascending: false });

        if (error) throw error;

        // Transform to get other participant
        const transformedConversations = (data || []).map((conv: any) => {
          const otherParticipant = conv.participant_1 === profile.id
            ? conv.participant_2_profile
            : conv.participant_1_profile;
          
          return {
            ...conv,
            other_participant: otherParticipant as Profile,
            unread_count: 0, // TODO: Count unread messages
          } as ConversationWithParticipant;
        });

        setConversations(transformedConversations);
      } catch (error) {
        console.error('Failed to load conversations:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadConversations();
  }, [profile, supabase]);

  // Load messages for selected conversation
  useEffect(() => {
    const loadMessages = async () => {
      if (!selectedConversation) return;

      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', selectedConversation.id)
        .order('created_at', { ascending: true });

      if (error) {
        console.error('Failed to load messages:', error);
        return;
      }

      setMessages(data || []);

      // Mark messages as read
      if (profile) {
        await supabase
          .from('messages')
          // @ts-expect-error - Supabase type inference issue with Database type
          .update({ read: true })
          .eq('conversation_id', selectedConversation.id)
          .neq('sender_id', profile.id)
          .eq('read', false);
      }
    };

    loadMessages();
  }, [selectedConversation, profile, supabase]);

  // Subscribe to new messages
  useEffect(() => {
    if (!selectedConversation) return;

    const channel = supabase
      .channel(`messages:${selectedConversation.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${selectedConversation.id}`,
        },
        (payload) => {
          setMessages(prev => [...prev, payload.new as Message]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedConversation, supabase]);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Send message
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !selectedConversation || !newMessage.trim()) return;

    setIsSending(true);
    try {
      const insertData: MessageInsert = {
        conversation_id: selectedConversation.id,
        sender_id: profile.id,
        content: newMessage.trim(),
      };
      const { error } = await supabase
        .from('messages')
        // @ts-expect-error - Supabase type inference issue with Database type
        .insert(insertData);

      if (error) throw error;
      setNewMessage('');
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setIsSending(false);
    }
  };

  if (!profile) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-slate-500">Please log in to view messages</p>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-4rem)] flex">
      {/* Conversations sidebar */}
      <div className="w-80 border-r border-white/[0.06] flex flex-col">
        <div className="p-4 border-b border-white/[0.06]">
          <h1 className="text-xl font-semibold text-white">Messages</h1>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {isLoading ? (
            <div className="p-4 space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex gap-3">
                  <div className="w-12 h-12 rounded-full skeleton" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-24 skeleton rounded" />
                    <div className="h-3 w-32 skeleton rounded" />
                  </div>
                </div>
              ))}
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              <p>No messages yet</p>
            </div>
          ) : (
            conversations.map((conv) => (
              <button
                key={conv.id}
                onClick={() => setSelectedConversation(conv)}
                className={`
                  w-full flex items-center gap-3 p-4
                  ${selectedConversation?.id === conv.id ? 'bg-surface-100' : 'hover:bg-surface-50'}
                  transition-colors text-left
                `}
              >
                <UserAvatar
                  src={conv.other_participant?.avatar_url}
                  username={conv.other_participant?.username}
                  size="md"
                />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-white truncate">
                    {conv.other_participant?.display_name || conv.other_participant?.username}
                  </p>
                  <p className="text-xs text-slate-500 truncate">
                    {formatDistanceToNow(new Date(conv.last_message_at), { addSuffix: true })}
                  </p>
                </div>
                {conv.unread_count > 0 && (
                  <span className="w-5 h-5 bg-accent rounded-full flex items-center justify-center text-[10px] font-bold text-surface-DEFAULT">
                    {conv.unread_count}
                  </span>
                )}
              </button>
            ))
          )}
        </div>
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col">
        {selectedConversation ? (
          <>
            {/* Chat header */}
            <div className="h-16 border-b border-white/[0.06] flex items-center gap-3 px-6">
              <UserAvatar
                src={selectedConversation.other_participant?.avatar_url}
                username={selectedConversation.other_participant?.username}
                size="sm"
              />
              <div>
                <p className="font-medium text-white">
                  {selectedConversation.other_participant?.display_name || selectedConversation.other_participant?.username}
                </p>
                <p className="text-xs text-slate-500">
                  @{selectedConversation.other_participant?.username}
                </p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
              {messages.map((message) => {
                const isOwn = message.sender_id === profile.id;
                
                return (
                  <motion.div
                    key={message.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`
                        max-w-[70%] px-4 py-2 rounded-2xl
                        ${isOwn 
                          ? 'bg-accent text-surface-DEFAULT rounded-br-md' 
                          : 'bg-surface-100 text-white rounded-bl-md'
                        }
                      `}
                    >
                      <p className="text-sm">{message.content}</p>
                      <p className={`text-[10px] mt-1 ${isOwn ? 'text-surface-DEFAULT/60' : 'text-slate-500'}`}>
                        {formatDistanceToNow(new Date(message.created_at), { addSuffix: true })}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={handleSendMessage} className="p-4 border-t border-white/[0.06]">
              <div className="flex gap-3">
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type a message..."
                  disabled={isSending}
                  className="input flex-1"
                />
                <Button
                  type="submit"
                  disabled={!newMessage.trim()}
                  isLoading={isSending}
                >
                  Send
                </Button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-surface-100 flex items-center justify-center">
                <span className="text-4xl">💬</span>
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Your Messages</h3>
              <p className="text-slate-500">Select a conversation to start chatting</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

