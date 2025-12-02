'use client';

/**
 * Studio session management
 * Persists studio state (current step, selected avatar) across page reloads
 */

const SESSION_STORAGE_KEY = 'studio_session';

export interface StudioSession {
  currentStep: number;
  selectedAvatarId: string | null;
  lastUpdated: number;
}

/**
 * Save studio session to sessionStorage
 */
export function saveStudioSession(session: StudioSession): void {
  if (typeof window === 'undefined') return;
  
  try {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({
      ...session,
      lastUpdated: Date.now(),
    }));
  } catch (error) {
    console.error('Failed to save studio session:', error);
  }
}

/**
 * Load studio session from sessionStorage
 */
export function loadStudioSession(): StudioSession | null {
  if (typeof window === 'undefined') return null;
  
  try {
    const stored = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!stored) return null;
    
    const session = JSON.parse(stored) as StudioSession;
    
    // Validate session structure
    if (typeof session.currentStep === 'number' && 
        (session.selectedAvatarId === null || typeof session.selectedAvatarId === 'string')) {
      return session;
    }
    
    return null;
  } catch (error) {
    console.error('Failed to load studio session:', error);
    return null;
  }
}

/**
 * Clear studio session
 */
export function clearStudioSession(): void {
  if (typeof window === 'undefined') return;
  
  try {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch (error) {
    console.error('Failed to clear studio session:', error);
  }
}

