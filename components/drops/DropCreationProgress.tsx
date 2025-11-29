'use client';

import React from 'react';
import { motion } from 'framer-motion';
import type { DropCreationProgress as DropCreationProgressType } from '@/hooks/use-drops';

interface DropCreationProgressProps {
  progress: DropCreationProgressType;
}

const stageLabels: Record<DropCreationProgressType['stage'], string> = {
  uploading: 'Uploading Assets',
  'creating-cm': 'Creating Candy Machine',
  'adding-items': 'Adding Items',
  complete: 'Complete',
};

const DropCreationProgressComponent: React.FC<DropCreationProgressProps> = ({ progress }) => {
  const getStageIcon = (stage: DropCreationProgressType['stage']) => {
    switch (stage) {
      case 'uploading':
        return '📤';
      case 'creating-cm':
        return '⚙️';
      case 'adding-items':
        return '📦';
      case 'complete':
        return '✅';
    }
  };

  const getStageColor = (stage: DropCreationProgressType['stage']) => {
    switch (stage) {
      case 'uploading':
        return 'from-blue-500 to-blue-400';
      case 'creating-cm':
        return 'from-purple-500 to-purple-400';
      case 'adding-items':
        return 'from-indigo-500 to-indigo-400';
      case 'complete':
        return 'from-green-500 to-green-400';
    }
  };

  return (
    <div className="bg-surface-100 border border-white/10 rounded-xl p-6 space-y-4">
      {/* Stage Header */}
      <div className="flex items-center gap-3">
        <span className="text-2xl">{getStageIcon(progress.stage)}</span>
        <div className="flex-1">
          <h3 className="text-sm font-medium text-white">
            {stageLabels[progress.stage]}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">{progress.message}</p>
        </div>
        <span className="text-sm font-medium text-slate-300 tabular-nums">
          {progress.progress}%
        </span>
      </div>

      {/* Progress Bar */}
      <div className="relative">
        <div className="h-2 bg-surface-200 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progress.progress}%` }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className={`h-full bg-gradient-to-r ${getStageColor(progress.stage)} rounded-full`}
          />
        </div>
        {progress.currentItem !== undefined && progress.totalItems !== undefined && (
          <div className="mt-2 flex justify-between text-xs text-slate-400">
            <span>
              {progress.currentItem} / {progress.totalItems} items
            </span>
            <span>
              {Math.round((progress.currentItem / progress.totalItems) * 100)}% complete
            </span>
          </div>
        )}
      </div>

      {/* Stage Indicators */}
      <div className="flex items-center justify-between pt-2">
        {(['uploading', 'creating-cm', 'adding-items', 'complete'] as const).map((stage, index) => {
          const isActive = progress.stage === stage;
          const isCompleted =
            stage === 'uploading' && progress.stage !== 'uploading' ||
            stage === 'creating-cm' && ['adding-items', 'complete'].includes(progress.stage) ||
            stage === 'adding-items' && progress.stage === 'complete' ||
            stage === 'complete' && progress.stage === 'complete';

          return (
            <div key={stage} className="flex items-center flex-1">
              <div className="flex flex-col items-center flex-1">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium transition-all ${
                    isCompleted
                      ? 'bg-green-500 text-white'
                      : isActive
                      ? 'bg-accent text-white'
                      : 'bg-surface-200 text-slate-500'
                  }`}
                >
                  {isCompleted ? '✓' : index + 1}
                </div>
                <span
                  className={`text-xs mt-1 ${
                    isActive || isCompleted ? 'text-white' : 'text-slate-500'
                  }`}
                >
                  {stageLabels[stage].split(' ')[0]}
                </span>
              </div>
              {index < 3 && (
                <div
                  className={`h-0.5 flex-1 mx-2 transition-all ${
                    isCompleted ? 'bg-green-500' : 'bg-surface-200'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export { DropCreationProgressComponent as DropCreationProgress };

