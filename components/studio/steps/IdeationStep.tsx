'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { PresetTemplates } from '@/components/prompts';
import { ImageUploadStep } from './ImageUploadStep';
import { DEFAULT_AVATAR_PROMPT } from '@/lib/constants/gemini';

interface IdeationStepProps {
  onGenerate: (prompt: string) => void;
  onTransform?: (imageData: string, stylePrompt: string) => void;
  isGenerating: boolean;
  isTransforming?: boolean;
}

export const IdeationStep: React.FC<IdeationStepProps> = ({ 
  onGenerate, 
  onTransform,
  isGenerating,
  isTransforming = false,
}) => {
  const [prompt, setPrompt] = useState(DEFAULT_AVATAR_PROMPT);
  const [activeTab, setActiveTab] = useState<'prompt' | 'upload'>('prompt');

  const handleTransform = async (imageData: string, stylePrompt: string) => {
    if (onTransform) {
      await onTransform(imageData, stylePrompt);
    }
  };

  return (
    <div className="max-w-2xl mx-auto w-full animate-fade-in">
      {/* Tabs */}
      <div className="mb-6 flex items-center gap-2 bg-surface-100 rounded-xl p-1">
        <button
          onClick={() => setActiveTab('prompt')}
          disabled={isGenerating || isTransforming}
          className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'prompt'
              ? 'bg-accent/20 text-accent border border-accent/30'
              : 'text-slate-400 hover:text-white hover:bg-surface-200'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          💡 Prompt
        </button>
        <button
          onClick={() => setActiveTab('upload')}
          disabled={isGenerating || isTransforming}
          className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
            activeTab === 'upload'
              ? 'bg-accent/20 text-accent border border-accent/30'
              : 'text-slate-400 hover:text-white hover:bg-surface-200'
          } disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          📤 Upload Image
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'prompt' && (
        <div className="glass rounded-2xl p-8 text-center">
          <div className="mb-6">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-accent to-magenta mx-auto flex items-center justify-center shadow-lg shadow-accent/20 mb-4 text-3xl">
              💡
            </div>
            <h2 className="text-2xl font-display font-bold text-white mb-2">Create Your Concept</h2>
            <p className="text-slate-400">Describe your character in detail to generate a base avatar.</p>
          </div>

          <div className="space-y-6 text-left">
            <div className="relative group">
              <label className="block text-sm font-medium text-slate-400 mb-2">
                Character Description
              </label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                disabled={isGenerating}
                placeholder="E.g., A cyberpunk samurai with neon armor..."
                className="input-lg resize-none h-40 focus:ring-gold/50"
              />
              <div className="absolute bottom-4 right-4 text-xs font-mono text-slate-500 pointer-events-none bg-surface-50/80 px-2 py-1 rounded border border-white/[0.06]">
                {prompt.length} chars
              </div>
            </div>

            {/* Preset Templates - Compact inline */}
            <PresetTemplates
              onSelectTemplate={(templatePrompt) => setPrompt(templatePrompt)}
              disabled={isGenerating}
              variant="compact"
            />

            <Button 
              onClick={() => onGenerate(prompt)} 
              disabled={isGenerating || !prompt.trim()} 
              isLoading={isGenerating}
              variant="gradient"
              size="lg"
              className="w-full shadow-glow"
            >
              {isGenerating ? 'Forging Character...' : 'Generate Concept'}
            </Button>

            <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
              <span>Powered by</span>
              <span className="font-mono text-accent">gemini-2.5-flash-image</span>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'upload' && onTransform && (
        <ImageUploadStep
          onTransform={handleTransform}
          isTransforming={isTransforming}
        />
      )}
    </div>
  );
};

