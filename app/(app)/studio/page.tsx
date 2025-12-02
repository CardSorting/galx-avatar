'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAvatarStudio } from '@/hooks/use-avatar-studio';
import { StudioStepper, IdeationStep, CollectionStep, EditorStep } from '@/components/studio';
import { ErrorToast } from '@/components/layout/ErrorToast';
import { saveStudioSession, loadStudioSession, clearStudioSession } from '@/lib/client/studio-session';

const STEPS = ['Ideation', 'Collection', 'Edit'];

export default function StudioPage() {
  const { state, selectedAvatar, actions } = useAvatarStudio();
  const searchParams = useSearchParams();
  const [currentStep, setCurrentStep] = useState(1);
  const prevAvatarIdRef = useRef<string | null>(null);
  const hasInitializedRef = useRef(false);

  // Initialize session and handle URL params
  // Use avatar IDs array for comparison instead of full state object
  const avatarIds = useMemo(() => state.avatars.map(a => a.id), [state.avatars]);
  const avatarIdFromUrl = searchParams.get('id');
  
  useEffect(() => {
    if (hasInitializedRef.current) return;
    hasInitializedRef.current = true;

    const initializeSession = async () => {
      // Check for avatar ID from URL (vault navigation)
      // Check for avatar ID from sessionStorage (legacy dashboard navigation)
      const storedAvatarId = typeof window !== 'undefined' 
        ? sessionStorage.getItem('studioSelectedAvatarId')
        : null;

      const targetAvatarId = avatarIdFromUrl || storedAvatarId;

      if (targetAvatarId) {
        // Check if avatar exists in local state using memoized IDs
        const avatarExists = avatarIds.includes(targetAvatarId);
        
        if (avatarExists) {
          // Avatar already in studio, select it
          actions.selectAvatar(targetAvatarId);
          setCurrentStep(2);
          if (storedAvatarId) {
            sessionStorage.removeItem('studioSelectedAvatarId');
          }
        } else {
          // Avatar not in studio, try to import from vault
          try {
            const imported = await actions.importAvatarFromVault(targetAvatarId);
            if (imported) {
              actions.selectAvatar(imported.id);
              setCurrentStep(2);
            }
          } catch (error) {
            console.error('Failed to import avatar from vault:', error);
          }
          if (storedAvatarId) {
            sessionStorage.removeItem('studioSelectedAvatarId');
          }
        }
      } else {
        // No specific avatar, try to restore session
        const savedSession = loadStudioSession();
        if (savedSession) {
          setCurrentStep(savedSession.currentStep);
          if (savedSession.selectedAvatarId) {
            const avatarExists = avatarIds.includes(savedSession.selectedAvatarId);
            if (avatarExists) {
              actions.selectAvatar(savedSession.selectedAvatarId);
            }
          }
        }
      }
    };

    initializeSession();
    // Only depend on avatarIds (memoized) and avatarIdFromUrl, not full state/actions objects
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [avatarIdFromUrl, avatarIds]);

  // Persist session state
  useEffect(() => {
    if (hasInitializedRef.current) {
      saveStudioSession({
        currentStep,
        selectedAvatarId: state.selectedAvatarId,
        lastUpdated: Date.now(),
      });
    }
  }, [currentStep, state.selectedAvatarId]);

  // Auto-navigation logic
  useEffect(() => {
    // Detect if a NEW avatar has been selected (due to generation or selection)
    if (state.selectedAvatarId && state.selectedAvatarId !== prevAvatarIdRef.current) {
      // If we are on Step 1 (Ideation), move to Step 2 (Collection) after generation
      if (currentStep === 1) {
        setCurrentStep(2);
      }
    }
    
    // If we lose the selected avatar while on Collection or Editor step, don't reset to step 1
    // Only reset if we're explicitly navigating away
    if (!state.selectedAvatarId && currentStep > 1 && prevAvatarIdRef.current) {
      // Avatar was deselected, but stay on current step if there are avatars available
      if (state.avatars.length === 0) {
        // Only reset if there are no avatars at all
        setCurrentStep(1);
      }
    }
    
    // Update ref
    prevAvatarIdRef.current = state.selectedAvatarId;
  }, [state.selectedAvatarId, state.avatars.length, currentStep]);

  const handleStepClick = (step: number) => {
    // Prevent entering Editor(3) if no avatar is selected
    if (step === 3 && !selectedAvatar) {
      return; 
    }
    setCurrentStep(step);
  };

  const handleCollectionSelect = (id: string) => {
    actions.selectAvatar(id);
    // Stay on collection step to show the action menu
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8">
      {/* Studio Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-display font-bold text-white mb-2">Avatar Studio</h1>
            <p className="text-slate-400">Create, collect, and edit your AI avatars</p>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => {
                clearStudioSession();
                setCurrentStep(1);
                actions.selectAvatar('');
              }}
              className="hidden sm:flex items-center gap-2 px-4 py-2 text-sm text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors border border-white/[0.06]"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Reset Session
            </button>
          </div>
        </div>
      </div>

      {/* Stepper Navigation */}
      <div className="mb-8">
        <StudioStepper 
          currentStep={currentStep} 
          onStepClick={handleStepClick}
          steps={STEPS} 
        />
      </div>

      {/* View Switcher */}
      <div className="w-full">
        {currentStep === 1 && (
          <IdeationStep 
            onGenerate={actions.generate}
            onTransform={actions.transform}
            isGenerating={state.loadingState === 'generating'}
            isTransforming={state.loadingState === 'generating'}
          />
        )}

        {currentStep === 2 && (
          <CollectionStep 
            avatars={state.avatars}
            selectedAvatarId={state.selectedAvatarId}
            onSelect={handleCollectionSelect}
            onDeleteAll={actions.deleteAll}
            onDeleteAvatar={actions.deleteAvatar}
            onNavigateToEditor={() => setCurrentStep(3)}
            onReloadAvatars={actions.reloadAvatars}
            onImportAvatars={actions.importAvatarsFromVault}
            onImportAll={actions.importAllFromVault}
            isImporting={state.loadingState === 'importing'}
          />
        )}

        {currentStep === 3 && !selectedAvatar && (
          <div className="text-center py-20 glass rounded-2xl border border-dashed border-white/[0.06]">
            <p className="text-slate-400 mb-4">No avatar selected.</p>
            <button 
              onClick={() => setCurrentStep(2)}
              className="text-accent hover:text-accent-400 font-medium underline transition-colors"
            >
              Go to Collection
            </button>
          </div>
        )}

        {currentStep === 3 && selectedAvatar && (
          <EditorStep 
            avatar={selectedAvatar}
            state={state}
            actions={actions}
          />
        )}
      </div>

      {/* Global Error Toast */}
      {state.error && (
        <ErrorToast 
          message={state.error} 
          onDismiss={actions.dismissError} 
        />
      )}
    </div>
  );
}

