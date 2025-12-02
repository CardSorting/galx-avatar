'use client';

import { useReducer, useCallback, useEffect, useMemo } from 'react';
import { avatarStorage } from '@/lib/client/storage';
import { apiClient } from '@/lib/client/api';
import { createAvatar } from '@/lib/client/avatar';
import { convertDBAvatarToAvatar, convertDBAvatarsToAvatars } from '@/lib/client/avatar-converter';
import { avatarStorageService } from '@/lib/supabase/storage';
import { useAuth } from '@/components/providers/AuthProvider';
import type { Avatar, AvatarState, AvatarAction } from '@/types/avatar';
import type { DBAvatar } from '@/types/database';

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
      // Merge loaded avatars with existing state, avoiding duplicates
      const existingIds = new Set(state.avatars.map(a => a.id));
      const newAvatars = action.payload.filter(a => !existingIds.has(a.id));
      const mergedAvatars = [...state.avatars, ...newAvatars].sort((a, b) => b.createdAt - a.createdAt);
      
      // Preserve selectedAvatarId if it still exists in merged list
      const selectedStillExists = mergedAvatars.some(a => a.id === state.selectedAvatarId);
      const preservedSelectedId = selectedStillExists ? state.selectedAvatarId : null;
      
      return { 
        ...state, 
        avatars: mergedAvatars,
        selectedAvatarId: preservedSelectedId
      };

    case 'IMPORT_START':
      return { ...state, loadingState: 'importing', error: null };

    case 'IMPORT_AVATARS':
      // Merge imported avatars with existing state, avoiding duplicates
      const existingImportIds = new Set(state.avatars.map(a => a.id));
      const importedAvatars = action.payload.filter(a => !existingImportIds.has(a.id));
      const mergedImported = [...state.avatars, ...importedAvatars].sort((a, b) => b.createdAt - a.createdAt);
      
      // Save imported avatars to IndexedDB
      importedAvatars.forEach(avatar => {
        avatarStorage.saveAvatar(avatar).catch(err => 
          console.error('Failed to save imported avatar to IndexedDB:', err)
        );
      });
      
      return {
        ...state,
        loadingState: 'idle',
        avatars: mergedImported,
        // Select first imported avatar if none selected
        selectedAvatarId: state.selectedAvatarId || (importedAvatars.length > 0 ? importedAvatars[0].id : null),
      };

    case 'IMPORT_FAILURE':
      return { ...state, loadingState: 'idle', error: action.payload };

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

  const reloadAvatars = useCallback(async () => {
    try {
      const savedAvatars = await avatarStorage.getAllAvatars();
      if (savedAvatars && savedAvatars.length > 0) {
        dispatch({ type: 'LOAD_SUCCESS', payload: savedAvatars });
      }
    } catch (error) {
      console.error('Failed to reload avatars:', error);
    }
  }, []);

  /**
   * Import a single avatar from vault (Supabase) into studio
   */
  const importAvatarFromVault = useCallback(async (avatarId: string): Promise<Avatar | null> => {
    if (!user?.id) {
      throw new Error('User must be authenticated to import avatars from vault');
    }

    dispatch({ type: 'IMPORT_START' });

    try {
      // Fetch avatar from Supabase
      const dbAvatar = await avatarStorageService.getAvatar(avatarId);
      if (!dbAvatar) {
        throw new Error('Avatar not found');
      }

      // Verify ownership
      if (dbAvatar.user_id !== user.id) {
        throw new Error('You do not have permission to import this avatar');
      }

      // Convert to studio format
      const avatar = await convertDBAvatarToAvatar(dbAvatar);
      
      // Save to IndexedDB
      await avatarStorage.saveAvatar(avatar);
      
      // Add to state
      dispatch({ type: 'IMPORT_AVATARS', payload: [avatar] });
      
      return avatar;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to import avatar';
      dispatch({ type: 'IMPORT_FAILURE', payload: message });
      console.error('Import failed:', error);
      return null;
    }
  }, [user]);

  /**
   * Import multiple avatars from vault (Supabase) into studio
   */
  const importAvatarsFromVault = useCallback(async (avatarIds: string[]): Promise<Avatar[]> => {
    if (!user?.id) {
      throw new Error('User must be authenticated to import avatars from vault');
    }

    if (avatarIds.length === 0) {
      return [];
    }

    dispatch({ type: 'IMPORT_START' });

    try {
      // Fetch all avatars from Supabase
      const dbAvatars: DBAvatar[] = [];
      for (const avatarId of avatarIds) {
        try {
          const dbAvatar = await avatarStorageService.getAvatar(avatarId);
          if (dbAvatar && dbAvatar.user_id === user.id) {
            dbAvatars.push(dbAvatar);
          }
        } catch (err) {
          console.warn(`Failed to fetch avatar ${avatarId}:`, err);
        }
      }

      if (dbAvatars.length === 0) {
        throw new Error('No avatars found or you do not have permission');
      }

      // Convert to studio format
      const avatars = await convertDBAvatarsToAvatars(dbAvatars);
      
      // Save to IndexedDB
      await Promise.all(avatars.map(avatar => avatarStorage.saveAvatar(avatar)));
      
      // Add to state
      dispatch({ type: 'IMPORT_AVATARS', payload: avatars });
      
      return avatars;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to import avatars';
      dispatch({ type: 'IMPORT_FAILURE', payload: message });
      console.error('Import failed:', error);
      return [];
    }
  }, [user]);

  /**
   * Import all user avatars from vault into studio
   */
  const importAllFromVault = useCallback(async (): Promise<Avatar[]> => {
    if (!user?.id) {
      throw new Error('User must be authenticated to import avatars from vault');
    }

    dispatch({ type: 'IMPORT_START' });

    try {
      // Fetch all user avatars from Supabase
      const dbAvatars = await avatarStorageService.getUserAvatars(user.id);
      
      if (dbAvatars.length === 0) {
        dispatch({ type: 'IMPORT_FAILURE', payload: 'No avatars found in vault' });
        return [];
      }

      // Convert to studio format
      const avatars = await convertDBAvatarsToAvatars(dbAvatars);
      
      // Save to IndexedDB
      await Promise.all(avatars.map(avatar => avatarStorage.saveAvatar(avatar)));
      
      // Add to state
      dispatch({ type: 'IMPORT_AVATARS', payload: avatars });
      
      return avatars;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to import avatars';
      dispatch({ type: 'IMPORT_FAILURE', payload: message });
      console.error('Import failed:', error);
      return [];
    }
  }, [user]);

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
      reloadAvatars,
      importAvatarFromVault,
      importAvatarsFromVault,
      importAllFromVault,
    },
  };
};

