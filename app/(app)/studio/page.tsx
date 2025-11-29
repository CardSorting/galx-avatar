'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useAvatarStudio } from '@/hooks/use-avatar-studio';
import { StudioStepper, IdeationStep, CollectionStep, EditorStep } from '@/components/studio';
import { ErrorToast } from '@/components/layout/ErrorToast';

const STEPS = ['Ideation', 'Collection', 'Edit'];

export default function StudioPage() {
  const { state, selectedAvatar, actions } = useAvatarStudio();
  const [currentStep, setCurrentStep] = useState(1);
  const prevAvatarIdRef = useRef<string | null>(null);

  // Check for avatar ID from dashboard navigation
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const storedAvatarId = sessionStorage.getItem('studioSelectedAvatarId');
      if (storedAvatarId && state.avatars.length > 0) {
        // Check if the avatar exists in the loaded avatars
        const avatarExists = state.avatars.some(a => a.id === storedAvatarId);
        if (avatarExists) {
          actions.selectAvatar(storedAvatarId);
          setCurrentStep(2); // Navigate to Collection step
          sessionStorage.removeItem('studioSelectedAvatarId'); // Clear after use
        }
      }
    }
  }, [state.avatars, actions]);

  // Auto-navigation logic
  useEffect(() => {
    // Detect if a NEW avatar has been selected (due to generation or selection)
    if (state.selectedAvatarId && state.selectedAvatarId !== prevAvatarIdRef.current) {
      // If we are on Step 1 (Ideation), move to Step 2 (Collection) after generation
      if (currentStep === 1) {
        setCurrentStep(2);
      }
    }
    
    // Update ref
    prevAvatarIdRef.current = state.selectedAvatarId;
  }, [state.selectedAvatarId, currentStep]);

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
          <button 
            onClick={() => setCurrentStep(1)}
            className="hidden sm:flex items-center gap-2 px-4 py-2 text-sm text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-colors border border-white/[0.06]"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Reset Workflow
          </button>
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

