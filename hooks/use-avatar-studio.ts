'use client';

import { useReducer, useCallback, useEffect, useMemo } from 'react';
import { avatarStorage } from '@/lib/client/storage';
import { apiClient } from '@/lib/client/api';
import { createAvatar } from '@/lib/client/avatar';
import { avatarStorageService } from '@/lib/supabase/storage';
import { useAuth } from '@/components/providers/AuthProvider';
import type { Avatar, AvatarState, AvatarAction } from '@/types/avatar';

const initialState: AvatarState = {
  avatars: [],
  selectedAvatarId: null,
  loadingState: 'idle',
  error: null,
};

function avatarReducer(state: AvatarState, action: AvatarAction): AvatarState {
  switch (action.type) {
    case 'GENERATE_START':
      return { ...state, loadingState: 'generating', error: null };
    
    case 'GENERATE_SUCCESS':
      return {
        ...state,
        loadingState: 'idle',
        avatars: [action.payload, ...state.avatars],
        selectedAvatarId: action.payload.id,
      };

    case 'GENERATE_FAILURE':
      return { ...state, loadingState: 'idle', error: action.payload };

    case 'SELECT_AVATAR':
      return { ...state, selectedAvatarId: action.payload };

    case 'EDIT_START':
      return { ...state, loadingState: 'editing', error: null };

    case 'EDIT_SUCCESS':
      return {
        ...state,
        loadingState: 'idle',
        avatars: [action.payload, ...state.avatars],
        selectedAvatarId: action.payload.id,
      };

    case 'EDIT_FAILURE':
      return { ...state, loadingState: 'idle', error: action.payload };

    case 'DELETE_AVATAR':
      const remainingAvatars = state.avatars.filter(a => a.id !== action.payload);
      return {
        ...state,
        avatars: remainingAvatars,
        selectedAvatarId: state.selectedAvatarId === action.payload ? null : state.selectedAvatarId
      };

    case 'DELETE_ALL':
      return { ...state, avatars: [], selectedAvatarId: null };

    case 'DISMISS_ERROR':
      return { ...state, error: null };

    case 'LOAD_SUCCESS':
      return { ...state, avatars: action.payload };

    default:
      return state;
  }
}

/**
 * Custom hook for managing avatar state across the application.
 * Now uses Next.js API routes for Gemini interactions.
 * Automatically saves avatars to Supabase when user is authenticated.
 */
export const useAvatarStudio = () => {
  const [state, dispatch] = useReducer(avatarReducer, initialState);
  const { user } = useAuth();

  // Initial Load from IndexedDB
  useEffect(() => {
    const hydrateState = async () => {
      try {
        const savedAvatars = await avatarStorage.getAllAvatars();
        if (savedAvatars && savedAvatars.length > 0) {
          dispatch({ type: 'LOAD_SUCCESS', payload: savedAvatars });
        }
      } catch (error) {
        console.error('Failed to hydrate state:', error);
      }
    };
    hydrateState();
  }, []);

  // Selector for currently active avatar
  const selectedAvatar = useMemo((): Avatar | undefined => {
    return state.avatars.find((a: Avatar) => a.id === state.selectedAvatarId);
  }, [state.avatars, state.selectedAvatarId]);

  // --- Actions ---

  const generate = useCallback(async (prompt: string) => {
    if (!prompt.trim()) return null;
    dispatch({ type: 'GENERATE_START' });
    
    try {
      const { imageData } = await apiClient.generateAvatar(prompt);
      const newAvatar = createAvatar(imageData, prompt);
      
      // Save to IndexedDB (local storage)
      await avatarStorage.saveAvatar(newAvatar);
      
      // Save to Supabase if user is authenticated
      if (user?.id) {
        try {
          await avatarStorageService.createAvatar(
            imageData,
            prompt,
            user.id,
            true, // isPublic
            undefined // parentId
          );
        } catch (dbError) {
          // Log but don't fail the generation if DB save fails
          console.warn('Failed to save avatar to database:', dbError);
        }
      }
      
      dispatch({ type: 'GENERATE_SUCCESS', payload: newAvatar });
      return newAvatar;
    } catch (error: unknown) {
      console.error("Generation workflow failed:", error);
      const message = error instanceof Error ? error.message : 'Generation failed';
      dispatch({ type: 'GENERATE_FAILURE', payload: message });
      return null;
    }
  }, [user]);

  const transform = useCallback(async (imageData: string, stylePrompt: string) => {
    if (!imageData || !stylePrompt.trim()) return null;
    dispatch({ type: 'GENERATE_START' });
    
    try {
      const { imageData: transformedImageData } = await apiClient.editAvatar(imageData, stylePrompt);
      const newAvatar = createAvatar(transformedImageData, stylePrompt);
      
      // Save to IndexedDB (local storage)
      await avatarStorage.saveAvatar(newAvatar);
      
      // Save to Supabase if user is authenticated
      if (user?.id) {
        try {
          await avatarStorageService.createAvatar(
            transformedImageData,
            stylePrompt,
            user.id,
            true, // isPublic
            undefined // parentId
          );
        } catch (dbError) {
          // Log but don't fail the transformation if DB save fails
          console.warn('Failed to save transformed avatar to database:', dbError);
        }
      }
      
      dispatch({ type: 'GENERATE_SUCCESS', payload: newAvatar });
      return newAvatar;
    } catch (error: unknown) {
      console.error("Transformation workflow failed:", error);
      const message = error instanceof Error ? error.message : 'Transformation failed';
      dispatch({ type: 'GENERATE_FAILURE', payload: message });
      return null;
    }
  }, [user]);

  const edit = useCallback(async (instruction: string) => {
    if (!selectedAvatar || !instruction.trim()) return null;
    dispatch({ type: 'EDIT_START' });
    
    try {
      const { imageData } = await apiClient.editAvatar(selectedAvatar.imageData, instruction);
      const newAvatar = createAvatar(imageData, instruction, selectedAvatar.id);
      
      // Save to IndexedDB (local storage)
      await avatarStorage.saveAvatar(newAvatar);
      
      // Save to Supabase if user is authenticated
      if (user?.id) {
        try {
          await avatarStorageService.createAvatar(
            imageData,
            instruction,
            user.id,
            true, // isPublic
            selectedAvatar.id // parentId for tracking lineage
          );
        } catch (dbError) {
          // Log but don't fail the edit if DB save fails
          console.warn('Failed to save edited avatar to database:', dbError);
        }
      }
      
      dispatch({ type: 'EDIT_SUCCESS', payload: newAvatar });
      return newAvatar;
    } catch (error: unknown) {
      console.error("Edit workflow failed:", error);
      const message = error instanceof Error ? error.message : 'Edit failed';
      dispatch({ type: 'EDIT_FAILURE', payload: message });
      return null;
    }
  }, [selectedAvatar, user]);

  const selectAvatar = useCallback((id: string) => {
    dispatch({ type: 'SELECT_AVATAR', payload: id });
  }, []);

  const deleteAvatar = useCallback(async (id: string) => {
    try {
      await avatarStorage.deleteAvatar(id);
      dispatch({ type: 'DELETE_AVATAR', payload: id });
    } catch (error) {
      console.error("Failed to delete avatar:", error);
      dispatch({ type: 'DELETE_AVATAR', payload: id });
    }
  }, []);

  const deleteAll = useCallback(async () => {
    try {
      await avatarStorage.clearStore();
      dispatch({ type: 'DELETE_ALL' });
    } catch (error) {
      console.error("Failed to clear library:", error);
      dispatch({ type: 'DELETE_ALL' });
    }
  }, []);

  const dismissError = useCallback(() => {
    dispatch({ type: 'DISMISS_ERROR' });
  }, []);

  return {
    state,
    selectedAvatar,
    actions: {
      generate,
      transform,
      edit,
      selectAvatar,
      deleteAvatar,
      deleteAll,
      dismissError,
    },
  };
};

