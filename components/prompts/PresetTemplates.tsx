'use client';

import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PRESET_TEMPLATES, getAllCategories, getTemplatesByCategory, type PresetTemplate } from '@/lib/constants/preset-templates';
import { track } from '@/lib/analytics';

interface PresetTemplatesProps {
  onSelectTemplate: (prompt: string) => void;
  disabled?: boolean;
  variant?: 'compact' | 'expanded'; // For different layout contexts
}

/**
 * PresetTemplates Component - Inline Version
 * 
 * Displays an expandable inline section with curated character templates.
 * Templates are shown directly in the flow, making them more discoverable
 * and accessible without modal interruptions.
 * 
 * Features:
 * - Expandable/collapsible inline section
 * - Category tabs for easy navigation
 * - Featured templates shown prominently
 * - Smooth animations and transitions
 * - Responsive grid layout
 * 
 * Separation of Concerns:
 * - Handles UI presentation only
 * - Delegates template selection to parent via callback
 * - Manages internal state (expansion, category selection)
 */
export const PresetTemplates: React.FC<PresetTemplatesProps> = ({
  onSelectTemplate,
  disabled = false,
  variant = 'expanded',
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<PresetTemplate['category'] | 'all' | 'featured'>('featured');

  const categories = getAllCategories();
  
  // Featured templates - mix of different categories
  const featuredTemplates = useMemo(() => {
    const featuredIds = ['ethereal-elf', 'cyber-samurai', 'cosmic-being', 'forest-spirit', 'neon-ninja', 'phoenix-sage'];
    return PRESET_TEMPLATES.filter(t => featuredIds.includes(t.id));
  }, []);

  const displayedTemplates = useMemo(() => {
    if (selectedCategory === 'featured') {
      return featuredTemplates;
    } else if (selectedCategory === 'all') {
      return PRESET_TEMPLATES;
    }
    return getTemplatesByCategory(selectedCategory);
  }, [selectedCategory, featuredTemplates]);

  const handleSelectTemplate = (template: PresetTemplate) => {
    onSelectTemplate(template.prompt);
    
    // Optionally collapse after selection in compact mode
    if (variant === 'compact') {
      setIsExpanded(false);
    }
    
    // Track template selection for analytics
    track('preset_template_selected', {
      template_id: template.id,
      template_category: template.category,
      template_title: template.title,
    });
  };

  const handleToggle = () => {
    const newExpanded = !isExpanded;
    setIsExpanded(newExpanded);
    
    if (newExpanded) {
      track('preset_templates_opened');
      // Reset to featured when opening
      setSelectedCategory('featured');
    }
  };

  // Compact variant: Just a button that expands inline
  if (variant === 'compact') {
    return (
      <div className="w-full">
        <button
          onClick={handleToggle}
          disabled={disabled}
          className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-surface-100 border border-white/10 hover:border-accent/30 hover:bg-surface-200 transition-all group disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <div className="flex items-center gap-2">
            <span className="text-lg">✨</span>
            <span className="text-sm font-medium text-white group-hover:text-accent transition-colors">
              Browse Character Templates
            </span>
          </div>
          <motion.svg
            animate={{ rotate: isExpanded ? 180 : 0 }}
            transition={{ duration: 0.2 }}
            className="w-5 h-5 text-slate-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </motion.svg>
        </button>

        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: 'easeInOut' }}
              className="overflow-hidden"
            >
              <div className="mt-4 pt-4 border-t border-white/10">
                <TemplateGrid
                  templates={displayedTemplates}
                  selectedCategory={selectedCategory}
                  categories={categories}
                  featuredTemplates={featuredTemplates}
                  onSelectTemplate={handleSelectTemplate}
                  onCategoryChange={setSelectedCategory}
                  disabled={disabled}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // Expanded variant: Always visible section below textarea
  return (
    <div className="w-full space-y-4">
      {/* Header with toggle */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xl">✨</span>
          <h3 className="text-sm font-semibold text-white">Character Templates</h3>
          <span className="text-xs text-slate-500">({PRESET_TEMPLATES.length} options)</span>
        </div>
        <button
          onClick={handleToggle}
          disabled={disabled}
          className="flex items-center gap-1 px-3 py-1.5 text-xs text-slate-400 hover:text-white bg-surface-100 border border-white/10 hover:border-white/20 rounded-lg transition-all disabled:opacity-50"
        >
          <span>{isExpanded ? 'Show Less' : 'Show More'}</span>
          <motion.svg
            animate={{ rotate: isExpanded ? 180 : 0 }}
            transition={{ duration: 0.2 }}
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </motion.svg>
        </button>
      </div>

      {/* Always show featured templates */}
      <TemplateGrid
        templates={isExpanded ? displayedTemplates : featuredTemplates.slice(0, 6)}
        selectedCategory={isExpanded ? selectedCategory : 'featured'}
        categories={categories}
        featuredTemplates={featuredTemplates}
        onSelectTemplate={handleSelectTemplate}
        onCategoryChange={setSelectedCategory}
        disabled={disabled}
        showCategories={isExpanded}
        compact={!isExpanded}
      />
    </div>
  );
};

/**
 * TemplateGrid Subcomponent
 * Handles the display of templates in a grid with category filtering
 */
interface TemplateGridProps {
  templates: PresetTemplate[];
  selectedCategory: PresetTemplate['category'] | 'all' | 'featured';
  categories: PresetTemplate['category'][];
  featuredTemplates: PresetTemplate[];
  onSelectTemplate: (template: PresetTemplate) => void;
  onCategoryChange: (category: PresetTemplate['category'] | 'all' | 'featured') => void;
  disabled?: boolean;
  showCategories?: boolean;
  compact?: boolean;
}

const TemplateGrid: React.FC<TemplateGridProps> = ({
  templates,
  selectedCategory,
  categories,
  onSelectTemplate,
  onCategoryChange,
  disabled = false,
  showCategories = true,
  compact = false,
}) => {
  return (
    <div className="space-y-4">
      {/* Category Tabs */}
      {showCategories && (
        <div className="flex flex-wrap gap-2 pb-2 border-b border-white/10">
          <button
            onClick={() => onCategoryChange('featured')}
            disabled={disabled}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all disabled:opacity-50 ${
              selectedCategory === 'featured'
                ? 'bg-accent/20 text-accent border border-accent/30'
                : 'bg-surface-100 text-slate-400 hover:text-white hover:bg-surface-200 border border-white/10'
            }`}
          >
            ⭐ Featured
          </button>
          <button
            onClick={() => onCategoryChange('all')}
            disabled={disabled}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all disabled:opacity-50 ${
              selectedCategory === 'all'
                ? 'bg-accent/20 text-accent border border-accent/30'
                : 'bg-surface-100 text-slate-400 hover:text-white hover:bg-surface-200 border border-white/10'
            }`}
          >
            All
          </button>
          {categories.map((category) => (
            <button
              key={category}
              onClick={() => onCategoryChange(category)}
              disabled={disabled}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all capitalize disabled:opacity-50 ${
                selectedCategory === category
                  ? 'bg-accent/20 text-accent border border-accent/30'
                  : 'bg-surface-100 text-slate-400 hover:text-white hover:bg-surface-200 border border-white/10'
              }`}
            >
              {category.replace('-', ' ')}
            </button>
          ))}
        </div>
      )}

      {/* Templates Grid */}
      <div className={`grid grid-cols-1 ${compact ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-4'} gap-3`}>
        <AnimatePresence mode="wait">
          {templates.map((template, index) => (
            <motion.button
              key={template.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ delay: index * 0.02, duration: 0.2 }}
              onClick={() => onSelectTemplate(template)}
              disabled={disabled}
              className="group relative text-left p-3 rounded-lg bg-surface-100 border border-white/10 hover:border-accent/30 hover:bg-surface-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden"
            >
              {/* Gradient overlay on hover */}
              <div className="absolute inset-0 bg-gradient-to-br from-accent/0 to-magenta/0 group-hover:from-accent/5 group-hover:to-magenta/5 transition-all pointer-events-none" />
              
              <div className="relative z-10 flex items-start gap-2.5">
                <span className="text-xl flex-shrink-0 mt-0.5">{template.emoji}</span>
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-white text-xs mb-1 group-hover:text-accent transition-colors truncate">
                    {template.title}
                  </h4>
                  <p className="text-xs text-slate-400 overflow-hidden text-ellipsis" style={{
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical' as const,
                  }}>
                    {template.description}
                  </p>
                  {!compact && (
                    <span className="inline-block mt-2 text-xs px-1.5 py-0.5 rounded bg-surface-200 text-slate-500 capitalize">
                      {template.category.replace('-', ' ')}
                    </span>
                  )}
                </div>
              </div>
            </motion.button>
          ))}
        </AnimatePresence>
      </div>

      {/* Empty State */}
      {templates.length === 0 && (
        <div className="text-center py-8">
          <p className="text-sm text-slate-400">No templates found in this category.</p>
        </div>
      )}
    </div>
  );
};
