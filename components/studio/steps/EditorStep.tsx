'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { Avatar, AvatarState, Trait } from '@/types/avatar';
import { Button } from '@/components/ui/Button';
import { TraitSelector } from '@/components/avatar/TraitSelector';
import { MadLibPromptGenerator } from '@/components/prompts';
import { TRAITS } from '@/lib/shared/traits';

// Internal component for optimized image rendering with double-buffering
const ImagePreview: React.FC<{ src: string; alt: string; isLoading: boolean }> = ({ src, alt, isLoading }) => {
  const [displaySrc, setDisplaySrc] = useState(src);
  const [previousSrc, setPreviousSrc] = useState<string | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    // If the incoming source is different from what we are displaying
    if (src !== displaySrc) {
      setPreviousSrc(displaySrc); // Capture current state as previous
      setIsTransitioning(true);   // Start transition state (hides foreground)
      
      // Create a loader to ensure data is ready before flipping switch
      const loader = new Image();
      loader.src = src;
      loader.onload = () => {
        setDisplaySrc(src);
        // Short delay to ensure DOM update, then reveal
        requestAnimationFrame(() => {
          setIsTransitioning(false);
        });
      };
    }
  }, [src, displaySrc]);

  return (
    <div className="relative w-full h-full bg-surface">
      {/* Background Layer (Previous Image) - Keeps view stable during transition */}
      {previousSrc && (isTransitioning || isLoading) && (
        <img 
          src={previousSrc} 
          alt="Previous State" 
          className="absolute inset-0 w-full h-full object-contain opacity-50 blur-[2px] scale-105 transition-all duration-700" 
        />
      )}
      
      {/* Foreground Layer (Active Image) */}
      <img 
        ref={imgRef}
        src={displaySrc} 
        alt={alt} 
        className={`w-full h-full object-contain relative z-10 transition-all duration-500 ease-out transform
          ${isTransitioning ? 'opacity-0 scale-95' : 'opacity-100 scale-100'}
        `}
      />

      {/* Loading Overlay */}
      <div 
        className={`absolute inset-0 flex flex-col items-center justify-center backdrop-blur-sm z-20 transition-all duration-300
        ${isLoading ? 'bg-surface/60 opacity-100 visible' : 'bg-transparent opacity-0 invisible pointer-events-none'}`}
      >
        <div className="glass-strong p-4 rounded-2xl shadow-2xl border border-accent/30 flex flex-col items-center animate-bounce-in">
          <svg className="animate-spin h-8 w-8 text-accent mb-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span className="text-accent font-bold text-xs uppercase tracking-widest">Processing</span>
        </div>
      </div>
    </div>
  );
};

interface EditorStepProps {
  avatar: Avatar;
  state: AvatarState;
  actions: {
    edit: (instruction: string) => Promise<Avatar | null>;
  };
}

export const EditorStep: React.FC<EditorStepProps> = ({ avatar, state, actions }) => {
  const [editPrompt, setEditPrompt] = useState('');
  const [activeTraitId, setActiveTraitId] = useState<string | null>(null);
  const [isRandomizing, setIsRandomizing] = useState(false);
  const [editorMode, setEditorMode] = useState<'quick' | 'madlib'>('quick');

  const handleManualEditSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (!editPrompt.trim()) return;
    actions.edit(editPrompt);
    setEditPrompt('');
  }, [actions, editPrompt]);

  const handleTraitClick = useCallback(async (trait: Trait) => {
    setActiveTraitId(trait.id);
    await actions.edit(trait.promptSuffix);
    setActiveTraitId(null);
  }, [actions]);

  const handleRandomize = useCallback(async () => {
    if (state.loadingState !== 'idle') return;
    setIsRandomizing(true);
    
    // Shuffle and pick 2-3 traits for a fun combo
    const shuffled = [...TRAITS].sort(() => 0.5 - Math.random());
    const count = Math.floor(Math.random() * 2) + 2; // 2 or 3
    const selected = shuffled.slice(0, count);
    const prompt = selected.map(t => t.promptSuffix).join('. ');
    
    await actions.edit(prompt);
    setIsRandomizing(false);
  }, [state.loadingState, actions]);

  const downloadAvatar = useCallback(() => {
    const link = document.createElement('a');
    link.href = avatar.imageData;
    link.download = `nano-banana-${avatar.id.slice(0, 6)}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [avatar.imageData, avatar.id]);

  return (
    <div className="flex flex-col lg:flex-row gap-8 w-full animate-fade-in">
      {/* Left Column: Visualizer */}
      <div className="flex-1 lg:max-w-md">
        <div className="sticky top-28 space-y-4">
          <div className="relative rounded-2xl overflow-hidden glass-strong aspect-square group ring-1 ring-white/5">
            <ImagePreview 
              src={avatar.imageData} 
              alt={avatar.prompt} 
              isLoading={state.loadingState === 'editing'}
            />
            
            {/* Download Button */}
            <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-30">
              <button 
                onClick={downloadAvatar}
                className="bg-surface-50/90 hover:bg-surface-100 text-white p-2 rounded-lg backdrop-blur-xl border border-white/[0.06] transition-colors shadow-lg"
                title="Download"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
              </button>
            </div>
            
            <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-4 z-20 pointer-events-none">
              <p className="text-white/90 text-sm font-medium line-clamp-2 drop-shadow-md">{avatar.prompt}</p>
            </div>
          </div>
          
          {/* Manual Prompt Input */}
          <div className="glass rounded-xl p-4">
            <form onSubmit={handleManualEditSubmit} className="flex gap-2">
              <input
                type="text"
                value={editPrompt}
                onChange={(e) => setEditPrompt(e.target.value)}
                placeholder="Custom instruction (e.g., 'Make it cybernetic')"
                className="input flex-1"
                disabled={state.loadingState !== 'idle'}
              />
              <Button 
                type="submit" 
                isLoading={state.loadingState === 'editing' && !activeTraitId && !isRandomizing}
                disabled={!editPrompt.trim()}
                variant="secondary"
                className="whitespace-nowrap"
              >
                Apply
              </Button>
            </form>
          </div>
        </div>
      </div>

      {/* Right Column: Controls */}
      <div className="flex-1 glass rounded-2xl p-6 lg:max-h-[800px] lg:overflow-y-auto custom-scrollbar">
        {/* Editor Mode Tabs */}
        <div className="mb-6 pb-4 border-b border-white/[0.06]">
          <div className="flex items-center gap-2 mb-4">
            <button
              onClick={() => setEditorMode('quick')}
              disabled={state.loadingState !== 'idle'}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                editorMode === 'quick'
                  ? 'bg-accent/20 text-accent border border-accent/30'
                  : 'bg-surface-100 text-slate-400 hover:text-white hover:bg-surface-200 border border-white/10'
              } disabled:opacity-50`}
            >
              Quick Edit
            </button>
            <button
              onClick={() => setEditorMode('madlib')}
              disabled={state.loadingState !== 'idle'}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                editorMode === 'madlib'
                  ? 'bg-accent/20 text-accent border border-accent/30'
                  : 'bg-surface-100 text-slate-400 hover:text-white hover:bg-surface-200 border border-white/10'
              } disabled:opacity-50`}
            >
              🧠 Dream-Builder
            </button>
          </div>
        </div>

        {/* Quick Edit Mode */}
        {editorMode === 'quick' && (
          <>
        <div className="mb-6 pb-4 border-b border-white/[0.06] flex items-center justify-between">
          <div>
            <h3 className="text-lg font-display font-bold text-white">Instant Editor</h3>
            <p className="text-xs text-slate-400">Click a trait to apply it immediately.</p>
          </div>
          <button 
            onClick={handleRandomize}
            disabled={state.loadingState !== 'idle'}
            className="text-xs bg-gradient-to-r from-accent to-magenta hover:from-accent-400 hover:to-magenta-400 text-white px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all shadow-lg shadow-accent/20 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isRandomizing ? (
              <>
                <svg className="animate-spin h-3 w-3 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span>Thinking...</span>
              </>
            ) : (
              <>
                <span>🎲</span> Surprise Me
              </>
            )}
          </button>
        </div>

        <TraitSelector 
          onTraitClick={handleTraitClick}
          disabled={state.loadingState !== 'idle'} 
          selectedTraits={[]} 
          loadingTraitId={activeTraitId}
        />
          </>
        )}

        {/* Dream-Builder Mode */}
        {editorMode === 'madlib' && (
          <div className="space-y-4">
            <div className="mb-4">
              <h3 className="text-lg font-display font-bold text-white mb-1">🧠 Dream-Builder</h3>
              <p className="text-xs text-slate-400">
                Convert your descriptions into modular templates with auto-fill and randomization.
              </p>
            </div>
            
            <MadLibPromptGenerator
              initialPrompt={avatar.prompt}
              onGenerate={(prompt) => {
                actions.edit(prompt);
                setEditorMode('quick'); // Switch back to quick edit after generating
              }}
              disabled={state.loadingState !== 'idle'}
            />
          </div>
        )}
      </div>
    </div>
  );
};

