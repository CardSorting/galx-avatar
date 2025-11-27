'use client';

import { useState, useCallback } from 'react';

interface UseDragAndDropOptions {
  collectionId: string;
  onDrop: (draggedId: string, draggedIndex: number, targetIndex: number) => Promise<void>;
}

interface UseDragAndDropReturn {
  draggedAvatarId: string | null;
  draggedIndex: number;
  dragOverIndex: number | null;
  handleDragStart: (e: React.DragEvent, avatarId: string, index: number) => void;
  handleDragOver: (e: React.DragEvent) => void;
  handleDrop: (e: React.DragEvent, targetIndex: number) => void;
  handleDragEnd: () => void;
  setDragOverIndex: (index: number | null) => void;
}

/**
 * Custom hook for managing drag and drop state and handlers
 * Consolidates drag-and-drop logic for collection avatars
 */
export function useDragAndDrop({
  onDrop,
}: UseDragAndDropOptions): UseDragAndDropReturn {
  const [draggedAvatarId, setDraggedAvatarId] = useState<string | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number>(-1);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const handleDragStart = useCallback((e: React.DragEvent, avatarId: string, index: number) => {
    setDraggedAvatarId(avatarId);
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/html', avatarId);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  const handleDrop = useCallback(async (e: React.DragEvent, targetIndex: number) => {
    e.preventDefault();

    if (draggedAvatarId === null || draggedIndex === -1) return;
    if (draggedIndex === targetIndex) {
      setDragOverIndex(null);
      setDraggedAvatarId(null);
      setDraggedIndex(-1);
      return;
    }

    try {
      await onDrop(draggedAvatarId, draggedIndex, targetIndex);
    } finally {
      setDragOverIndex(null);
      setDraggedAvatarId(null);
      setDraggedIndex(-1);
    }
  }, [draggedAvatarId, draggedIndex, onDrop]);

  const handleDragEnd = useCallback(() => {
    setDragOverIndex(null);
    setDraggedAvatarId(null);
    setDraggedIndex(-1);
  }, []);

  return {
    draggedAvatarId,
    draggedIndex,
    dragOverIndex,
    handleDragStart,
    handleDragOver,
    handleDrop,
    handleDragEnd,
    setDragOverIndex,
  };
}

