'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { DEFAULT_AVATAR_PROMPT } from '@/lib/constants/gemini';

interface IdeationStepProps {
  onGenerate: (prompt: string) => void;
  isGenerating: boolean;
}

export const IdeationStep: React.FC<IdeationStepProps> = ({ onGenerate, isGenerating }) => {
  const [prompt, setPrompt] = useState(DEFAULT_AVATAR_PROMPT);

  return (
    <div className="max-w-2xl mx-auto w-full animate-fade-in">
      <div className="bg-slate-800/40 rounded-2xl p-8 border border-slate-700/50 shadow-xl backdrop-blur-sm text-center">
        <div className="mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 mx-auto flex items-center justify-center shadow-lg shadow-indigo-500/20 mb-4 text-3xl">
            💡
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Create Your Concept</h2>
          <p className="text-slate-400">Describe your character in detail to generate a base avatar.</p>
        </div>

        <div className="space-y-6 text-left">
          <div className="relative group">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={isGenerating}
              placeholder="E.g., A cyberpunk samurai with neon armor..."
              className="w-full bg-slate-900 border border-slate-700 rounded-xl p-5 text-base focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none resize-none h-40 text-slate-200 placeholder-slate-600 transition-all shadow-inner disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <div className="absolute bottom-4 right-4 text-xs font-mono text-slate-500 pointer-events-none bg-slate-800/80 px-2 py-1 rounded">
              {prompt.length} chars
            </div>
          </div>

          <Button 
            onClick={() => onGenerate(prompt)} 
            disabled={isGenerating || !prompt.trim()} 
            isLoading={isGenerating}
            className="w-full py-4 text-lg shadow-xl shadow-indigo-900/20"
          >
            {isGenerating ? 'Forging Character...' : 'Generate Concept'}
          </Button>

          <div className="flex items-center justify-center gap-2 text-xs text-slate-500">
            <span>Powered by</span>
            <span className="font-mono text-indigo-400">gemini-2.5-flash-image</span>
          </div>
        </div>
      </div>
    </div>
  );
};

