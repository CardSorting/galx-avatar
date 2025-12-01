'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import { useAuth } from '@/components/providers/AuthProvider';
import { UserAvatar } from '@/components/ui/UserAvatar';
import { Button } from '@/components/ui/Button';
import { socialService } from '@/lib/supabase/social';
import { deduplicateRequest, createRequestKey } from '@/lib/shared/request-deduplication';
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

  // Track abort controller for request cancellation
  const abortControllerRef = useRef<AbortController | null>(null);

  const loadComments = useCallback(async () => {
    // Cancel previous request if still in flight
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Create new abort controller
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      setIsLoading(true);
      
      // Use request deduplication to prevent duplicate requests
      const requestKey = createRequestKey('comments', { avatarId });
      const data = await deduplicateRequest(requestKey, () => 
        socialService.getComments(avatarId, abortController.signal)
      );
      
      // Check if request was aborted
      if (abortController.signal.aborted) return;
      
      setComments(data);
    } catch (error: any) {
      // Ignore abort errors
      if (error?.name === 'AbortError') return;
      console.error('Failed to load comments:', error);
    } finally {
      if (!abortController.signal.aborted) {
        setIsLoading(false);
      }
    }
  }, [avatarId]);

  useEffect(() => {
    loadComments();
    
    // Cleanup: abort request on unmount
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [loadComments]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !newComment.trim()) return;

    const commentText = newComment.trim();
    const tempId = `temp-${Date.now()}`;
    
    // Optimistic update: add comment immediately to UI
    const optimisticComment: CommentWithAuthor = {
      id: tempId,
      avatar_id: avatarId,
      user_id: profile.id,
      parent_id: null,
      content: commentText,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      author: {
        id: profile.id,
        email: profile.email || '',
        username: profile.username,
        display_name: profile.display_name,
        avatar_url: profile.avatar_url,
        cover_url: null,
        bio: null,
        is_premium: false,
        tier: 'free',
        followers_count: 0,
        following_count: 0,
        total_likes: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      replies: [],
    };

    setComments(prev => [optimisticComment, ...prev]);
    setNewComment('');
    setIsSubmitting(true);

    try {
      const newCommentData = await socialService.addComment(avatarId, profile.id, commentText);
      
      // Replace optimistic comment with real one
      setComments(prev => prev.map(c => 
        c.id === tempId 
          ? { ...optimisticComment, ...newCommentData, id: newCommentData.id }
          : c
      ));
    } catch (error) {
      console.error('Failed to add comment:', error);
      // Revert optimistic update on error
      setComments(prev => prev.filter(c => c.id !== tempId));
      setNewComment(commentText); // Restore comment text
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReply = async (parentId: string) => {
    if (!profile || !replyContent.trim()) return;

    const replyText = replyContent.trim();
    const tempId = `temp-reply-${Date.now()}`;
    
    // Optimistic update: add reply immediately to UI
    const optimisticReply: CommentWithAuthor = {
      id: tempId,
      avatar_id: avatarId,
      user_id: profile.id,
      parent_id: parentId,
      content: replyText,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      author: {
        id: profile.id,
        email: profile.email || '',
        username: profile.username,
        display_name: profile.display_name,
        avatar_url: profile.avatar_url,
        cover_url: null,
        bio: null,
        is_premium: false,
        tier: 'free',
        followers_count: 0,
        following_count: 0,
        total_likes: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      replies: [],
    };

    // Add reply to parent comment's replies array
    setComments(prev => prev.map(comment => 
      comment.id === parentId
        ? { ...comment, replies: [...(comment.replies || []), optimisticReply] }
        : comment
    ));

    setReplyContent('');
    setReplyingTo(null);
    setIsSubmitting(true);

    try {
      const newReplyData = await socialService.addComment(avatarId, profile.id, replyText, parentId);
      
      // Replace optimistic reply with real one
      setComments(prev => prev.map(comment => 
        comment.id === parentId
          ? {
              ...comment,
              replies: (comment.replies || []).map(r => 
                r.id === tempId 
                  ? { ...optimisticReply, ...newReplyData, id: newReplyData.id }
                  : r
              ),
            }
          : comment
      ));
    } catch (error) {
      console.error('Failed to add reply:', error);
      // Revert optimistic update on error
      setComments(prev => prev.map(comment => 
        comment.id === parentId
          ? {
              ...comment,
              replies: (comment.replies || []).filter(r => r.id !== tempId),
            }
          : comment
      ));
      setReplyContent(replyText); // Restore reply text
      setReplyingTo(parentId); // Restore reply state
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = useCallback(async (commentId: string) => {
    if (!profile) return;
    
    // Optimistic update: remove comment immediately
    setComments(prev => prev.filter(c => c.id !== commentId));
    
    try {
      await socialService.deleteComment(commentId, profile.id);
      // No need to reload - optimistic update already applied
    } catch (error) {
      console.error('Failed to delete comment:', error);
      // Revert on error - reload comments
      await loadComments();
    }
  }, [profile, loadComments]);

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
              onReply={setReplyingTo}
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

// Memoize CommentItem to prevent unnecessary re-renders
const CommentItem: React.FC<CommentItemProps> = React.memo(({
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
  
  // Memoize formatted date to avoid recalculation
  const formattedDate = useMemo(
    () => formatDistanceToNow(new Date(comment.created_at), { addSuffix: true }),
    [comment.created_at]
  );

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
              {formattedDate}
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
}, (prevProps, nextProps) => {
  // Custom comparison function for React.memo
  // Only re-render if relevant props changed
  return (
    prevProps.comment.id === nextProps.comment.id &&
    prevProps.comment.content === nextProps.comment.content &&
    prevProps.comment.replies?.length === nextProps.comment.replies?.length &&
    prevProps.currentUserId === nextProps.currentUserId &&
    prevProps.isReplying === nextProps.isReplying &&
    prevProps.replyContent === nextProps.replyContent &&
    prevProps.isSubmitting === nextProps.isSubmitting &&
    prevProps.isReply === nextProps.isReply
  );
});

