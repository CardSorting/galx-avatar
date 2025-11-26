'use client';

import React, { useState, useEffect, useCallback, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Stepper } from '@/components/ui/Stepper';
import { Button } from '@/components/ui/Button';
import { TraitSelector } from '@/components/avatar/TraitSelector';
import { ErrorToast } from '@/components/layout/ErrorToast';
import { avatarStorage } from '@/lib/storage';
import { TRAITS } from '@/lib/traits';
import type { Avatar, Trait, EditAvatarResponse, ApiError } from '@/types';

// Internal component for optimized image rendering with double-buffering
const ImagePreview: React.FC<{ src: string; alt: string; isLoading: boolean }> = ({ src, alt, isLoading }) => {
  const [displaySrc, setDisplaySrc] = useState(src);
  const [previousSrc, setPreviousSrc] = useState<string | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (src !== displaySrc) {
      setPreviousSrc(displaySrc);
      setIsTransitioning(true);
      
      const loader = new Image();
      loader.src = src;
      loader.onload = () => {
        setDisplaySrc(src);
        requestAnimationFrame(() => {
          setIsTransitioning(false);
        });
      };
    }
  }, [src, displaySrc]);

  return (
    <div className="relative w-full h-full bg-slate-900">
      {previousSrc && (isTransitioning || isLoading) && (
        <img 
          src={previousSrc} 
          alt="Previous State" 
          className="absolute inset-0 w-full h-full object-contain opacity-50 blur-[2px] scale-105 transition-all duration-700" 
        />
      )}
      
      <img 
        ref={imgRef}
        src={displaySrc} 
        alt={alt} 
        className={`w-full h-full object-contain relative z-10 transition-all duration-500 ease-out transform
          ${isTransitioning ? 'opacity-0 scale-95' : 'opacity-100 scale-100'}
        `}
      />

      <div 
        className={`absolute inset-0 flex flex-col items-center justify-center backdrop-blur-sm z-20 transition-all duration-300
        ${isLoading ? 'bg-slate-900/60 opacity-100 visible' : 'bg-transparent opacity-0 invisible pointer-events-none'}`}
      >
        <div className="bg-slate-900/80 p-4 rounded-2xl shadow-2xl border border-indigo-500/30 flex flex-col items-center animate-bounce-in">
          <svg className="animate-spin h-8 w-8 text-indigo-400 mb-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span className="text-indigo-200 font-bold text-xs uppercase tracking-widest">Processing</span>
        </div>
      </div>
    </div>
  );
};

function EditorContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [avatar, setAvatar] = useState<Avatar | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editPrompt, setEditPrompt] = useState('');
  const [activeTraitId, setActiveTraitId] = useState<string | null>(null);
  const [isRandomizing, setIsRandomizing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load avatar on mount
  useEffect(() => {
    const loadAvatar = async () => {
      const avatarId = searchParams.get('id');
      
      if (!avatarId) {
        setIsLoading(false);
        return;
      }

      try {
        const allAvatars = await avatarStorage.getAllAvatars();
        const found = allAvatars.find(a => a.id === avatarId);
        
        if (found) {
          setAvatar(found);
        }
      } catch (err) {
        console.error('Failed to load avatar:', err);
        setError('Failed to load the avatar');
      } finally {
        setIsLoading(false);
      }
    };

    loadAvatar();
  }, [searchParams]);

  const handleEdit = useCallback(async (instruction: string) => {
    if (!avatar || !instruction.trim() || isEditing) return;

    setIsEditing(true);
    setError(null);

    try {
      const response = await fetch('/api/gemini/edit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageData: avatar.imageData,
          instruction: instruction.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        const errorData = data as ApiError;
        throw new Error(errorData.details || errorData.error || 'Edit failed');
      }

      const { imageData } = data as EditAvatarResponse;

      const newAvatar: Avatar = {
        id: crypto.randomUUID(),
        imageData,
        prompt: instruction.trim(),
        createdAt: Date.now(),
        parentId: avatar.id,
      };

      await avatarStorage.saveAvatar(newAvatar);
      setAvatar(newAvatar);
      
      // Update URL with new avatar ID
      router.replace(`/editor?id=${newAvatar.id}`);
    } catch (err) {
      console.error('Edit failed:', err);
      setError(err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsEditing(false);
    }
  }, [avatar, isEditing, router]);

  const handleManualEditSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    if (!editPrompt.trim()) return;
    handleEdit(editPrompt);
    setEditPrompt('');
  }, [handleEdit, editPrompt]);

  const handleTraitClick = useCallback(async (trait: Trait) => {
    setActiveTraitId(trait.id);
    await handleEdit(trait.promptSuffix);
    setActiveTraitId(null);
  }, [handleEdit]);

  const handleRandomize = useCallback(async () => {
    if (isEditing) return;
    setIsRandomizing(true);
    
    const shuffled = [...TRAITS].sort(() => 0.5 - Math.random());
    const count = Math.floor(Math.random() * 2) + 2;
    const selected = shuffled.slice(0, count);
    const prompt = selected.map(t => t.promptSuffix).join('. ');
    
    await handleEdit(prompt);
    setIsRandomizing(false);
  }, [isEditing, handleEdit]);

  const downloadAvatar = useCallback(() => {
    if (!avatar) return;
    const link = document.createElement('a');
    link.href = avatar.imageData;
    link.download = `nano-banana-${avatar.id.slice(0, 6)}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [avatar]);

  if (isLoading) {
    return (
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col items-center">
        <Stepper />
        <div className="w-full mt-8 flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-4">
            <svg className="animate-spin h-10 w-10 text-indigo-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p className="text-slate-400">Loading editor...</p>
          </div>
        </div>
      </main>
    );
  }

  if (!avatar) {
    return (
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col items-center">
        <Stepper />
        <div className="w-full mt-8">
          <div className="text-center py-20 bg-slate-800/20 rounded-2xl border border-dashed border-slate-700">
            <p className="text-slate-500 mb-4">No avatar selected.</p>
            <Link 
              href="/collection"
              className="text-indigo-400 hover:text-indigo-300 font-medium underline"
            >
              Go to Collection
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col items-center">
      <Stepper />

      <div className="w-full mt-8">
        <div className="flex flex-col lg:flex-row gap-8 w-full animate-fade-in">
          {/* Left Column: Visualizer */}
          <div className="flex-1 lg:max-w-md">
            <div className="sticky top-24 space-y-4">
              <div className="relative rounded-2xl overflow-hidden bg-slate-900 border border-slate-700 shadow-2xl aspect-square group ring-1 ring-white/5">
                <ImagePreview 
                  src={avatar.imageData} 
                  alt={avatar.prompt} 
                  isLoading={isEditing}
                />
                
                {/* Download Button */}
                <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity z-30">
                  <button 
                    onClick={downloadAvatar}
                    className="bg-black/50 hover:bg-black/70 text-white p-2 rounded-lg backdrop-blur border border-white/10 transition-colors shadow-lg"
                    title="Download"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                  </button>
                </div>
                
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-4 z-20 pointer-events-none">
                  <p className="text-white/90 text-sm font-medium line-clamp-2 drop-shadow-md">{avatar.prompt}</p>
                </div>
              </div>
              
              {/* Manual Prompt Input */}
              <div className="bg-slate-800/40 border border-slate-700/50 rounded-xl p-4 backdrop-blur-sm">
                <form onSubmit={handleManualEditSubmit} className="flex gap-2">
                  <input
                    type="text"
                    value={editPrompt}
                    onChange={(e) => setEditPrompt(e.target.value)}
                    placeholder="Custom instruction (e.g., 'Make it cybernetic')"
                    className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all placeholder-slate-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    disabled={isEditing}
                  />
                  <Button 
                    type="submit" 
                    isLoading={isEditing && !activeTraitId && !isRandomizing}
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
          <div className="flex-1 bg-slate-800/40 rounded-2xl border border-slate-700/50 backdrop-blur-sm p-6 lg:max-h-[800px] lg:overflow-y-auto custom-scrollbar">
            <div className="mb-6 pb-4 border-b border-slate-700/50 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-100">Instant Editor</h3>
                <p className="text-xs text-slate-500">Click a trait to apply it immediately.</p>
              </div>
              <button 
                onClick={handleRandomize}
                disabled={isEditing}
                className="text-xs bg-gradient-to-r from-purple-500 to-indigo-500 hover:from-purple-400 hover:to-indigo-400 text-white px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all shadow-lg shadow-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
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
              disabled={isEditing} 
              selectedTraits={[]} 
              loadingTraitId={activeTraitId}
            />
          </div>
        </div>
      </div>

      {error && <ErrorToast message={error} onDismiss={() => setError(null)} />}
    </main>
  );
}

export default function EditorPage() {
  return (
    <Suspense fallback={
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col items-center">
        <div className="w-full mt-8 flex items-center justify-center py-20">
          <div className="flex flex-col items-center gap-4">
            <svg className="animate-spin h-10 w-10 text-indigo-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            <p className="text-slate-400">Loading...</p>
          </div>
        </div>
      </main>
    }>
      <EditorContent />
    </Suspense>
  );
}

