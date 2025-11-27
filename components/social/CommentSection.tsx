'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import { useAuth } from '@/components/providers/AuthProvider';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { Button } from '@/components/ui/Button';
import { socialService } from '@/lib/supabase/social';
import type { CommentWithAuthor } from '@/types/database';

interface CommentSectionProps {
  avatarId: string;
}

export const CommentSection: React.FC<CommentSectionProps> = ({ avatarId }) => {
  const { profile } = useAuth();
  const [comments, setComments] = useState<CommentWithAuthor[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');

  useEffect(() => {
    loadComments();
  }, [avatarId]);

  const loadComments = async () => {
    try {
      const data = await socialService.getComments(avatarId);
      setComments(data);
    } catch (error) {
      console.error('Failed to load comments:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !newComment.trim()) return;

    setIsSubmitting(true);
    try {
      await socialService.addComment(avatarId, profile.id, newComment.trim());
      setNewComment('');
      await loadComments();
    } catch (error) {
      console.error('Failed to add comment:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReply = async (parentId: string) => {
    if (!profile || !replyContent.trim()) return;

    setIsSubmitting(true);
    try {
      await socialService.addComment(avatarId, profile.id, replyContent.trim(), parentId);
      setReplyContent('');
      setReplyingTo(null);
      await loadComments();
    } catch (error) {
      console.error('Failed to add reply:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    if (!profile) return;
    
    try {
      await socialService.deleteComment(commentId, profile.id);
      await loadComments();
    } catch (error) {
      console.error('Failed to delete comment:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Comment input */}
      {profile && (
        <form onSubmit={handleSubmit} className="flex gap-3">
          <UserAvatar
            src={profile.avatar_url}
            username={profile.username}
            size="sm"
          />
          <div className="flex-1 flex gap-2">
            <input
              type="text"
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Add a comment..."
              disabled={isSubmitting}
              className="input flex-1"
            />
            <Button
              type="submit"
              disabled={!newComment.trim()}
              isLoading={isSubmitting}
              size="sm"
            >
              Post
            </Button>
          </div>
        </form>
      )}

      {/* Comments list */}
      {isLoading ? (
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="flex gap-3">
              <div className="w-8 h-8 rounded-full skeleton" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-32 skeleton rounded" />
                <div className="h-4 w-full skeleton rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : comments.length === 0 ? (
        <p className="text-center text-slate-500 py-8">No comments yet. Be the first!</p>
      ) : (
        <div className="space-y-6">
          {comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              currentUserId={profile?.id}
              onDelete={handleDelete}
              onReply={(id) => setReplyingTo(id)}
              isReplying={replyingTo === comment.id}
              replyContent={replyContent}
              onReplyChange={setReplyContent}
              onSubmitReply={() => handleReply(comment.id)}
              onCancelReply={() => {
                setReplyingTo(null);
                setReplyContent('');
              }}
              isSubmitting={isSubmitting}
            />
          ))}
        </div>
      )}
    </div>
  );
};

interface CommentItemProps {
  comment: CommentWithAuthor;
  currentUserId?: string;
  onDelete: (id: string) => void;
  onReply: (id: string) => void;
  isReplying: boolean;
  replyContent: string;
  onReplyChange: (content: string) => void;
  onSubmitReply: () => void;
  onCancelReply: () => void;
  isSubmitting: boolean;
  isReply?: boolean;
}

const CommentItem: React.FC<CommentItemProps> = ({
  comment,
  currentUserId,
  onDelete,
  onReply,
  isReplying,
  replyContent,
  onReplyChange,
  onSubmitReply,
  onCancelReply,
  isSubmitting,
  isReply = false,
}) => {
  const isOwn = currentUserId === comment.user_id;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={isReply ? 'ml-11' : ''}
    >
      <div className="flex gap-3">
        <a href={`/profile/${comment.author?.username}`}>
          <UserAvatar
            src={comment.author?.avatar_url}
            username={comment.author?.username}
            size={isReply ? 'xs' : 'sm'}
          />
        </a>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <a
              href={`/profile/${comment.author?.username}`}
              className="font-medium text-white hover:text-accent transition-colors"
            >
              {comment.author?.display_name || comment.author?.username}
            </a>
            <span className="text-xs text-slate-500">
              {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
            </span>
          </div>
          
          <p className="text-slate-300 mt-1 break-words">{comment.content}</p>
          
          <div className="flex items-center gap-4 mt-2">
            {currentUserId && !isReply && (
              <button
                onClick={() => onReply(comment.id)}
                className="text-xs text-slate-500 hover:text-accent transition-colors"
              >
                Reply
              </button>
            )}
            {isOwn && (
              <button
                onClick={() => onDelete(comment.id)}
                className="text-xs text-slate-500 hover:text-red-400 transition-colors"
              >
                Delete
              </button>
            )}
          </div>

          {/* Reply input */}
          <AnimatePresence>
            {isReplying && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mt-3"
              >
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={replyContent}
                    onChange={(e) => onReplyChange(e.target.value)}
                    placeholder="Write a reply..."
                    className="input flex-1 text-sm py-2"
                    autoFocus
                  />
                  <Button
                    onClick={onSubmitReply}
                    disabled={!replyContent.trim()}
                    isLoading={isSubmitting}
                    size="sm"
                  >
                    Reply
                  </Button>
                  <Button
                    onClick={onCancelReply}
                    variant="ghost"
                    size="sm"
                  >
                    Cancel
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Replies */}
          {comment.replies && comment.replies.length > 0 && (
            <div className="mt-4 space-y-4">
              {comment.replies.map((reply) => (
                <CommentItem
                  key={reply.id}
                  comment={reply}
                  currentUserId={currentUserId}
                  onDelete={onDelete}
                  onReply={() => {}}
                  isReplying={false}
                  replyContent=""
                  onReplyChange={() => {}}
                  onSubmitReply={() => {}}
                  onCancelReply={() => {}}
                  isSubmitting={false}
                  isReply
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
};

