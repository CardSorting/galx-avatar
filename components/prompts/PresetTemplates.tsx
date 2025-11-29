'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { PRESET_TEMPLATES, getAllCategories, getTemplatesByCategory, type PresetTemplate } from '@/lib/constants/preset-templates';
import { track } from '@/lib/analytics';

interface PresetTemplatesProps {
  onSelectTemplate: (prompt: string) => void;
  disabled?: boolean;
}

/**
 * PresetTemplates Component
 * 
 * Displays a "Feeling Dreamy" button that opens a modal with curated
 * character templates. Users can browse by category and select a template
 * to automatically fill their prompt field.
 * 
 * Separation of Concerns:
 * - Handles UI presentation only
 * - Delegates template selection to parent via callback
 * - Manages modal state internally
 */
export const PresetTemplates: React.FC<PresetTemplatesProps> = ({
  onSelectTemplate,
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<PresetTemplate['category'] | 'all'>('all');

  const categories = getAllCategories();
  const displayedTemplates = selectedCategory === 'all' 
    ? PRESET_TEMPLATES 
    : getTemplatesByCategory(selectedCategory);

  const handleSelectTemplate = (template: PresetTemplate) => {
    onSelectTemplate(template.prompt);
    setIsOpen(false);
    
    // Track template selection for analytics
    track('preset_template_selected', {
      template_id: template.id,
      template_category: template.category,
      template_title: template.title,
    });
  };

  const handleOpenModal = () => {
    setIsOpen(true);
    track('preset_templates_opened');
  };

  return (
    <>
      {/* "Feeling Dreamy" Button */}
      <Button
        onClick={handleOpenModal}
        disabled={disabled}
        variant="ghost"
        size="md"
        className="group relative overflow-hidden"
        leftIcon={
          <span className="text-lg transition-transform group-hover:scale-110">
            ✨
          </span>
        }
      >
        Feeling Dreamy
      </Button>

      {/* Templates Modal */}
      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Choose Your Character Template"
      >
        <div className="p-6">
          {/* Category Filter */}
          <div className="mb-6">
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => setSelectedCategory('all')}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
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
                  onClick={() => setSelectedCategory(category)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all capitalize ${
                    selectedCategory === category
                      ? 'bg-accent/20 text-accent border border-accent/30'
                      : 'bg-surface-100 text-slate-400 hover:text-white hover:bg-surface-200 border border-white/10'
                  }`}
                >
                  {category.replace('-', ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* Templates Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[60vh] overflow-y-auto pr-2">
            <AnimatePresence mode="wait">
              {displayedTemplates.map((template, index) => (
                <motion.button
                  key={template.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: index * 0.03 }}
                  onClick={() => handleSelectTemplate(template)}
                  className="group text-left p-4 rounded-xl bg-surface-100 border border-white/10 hover:border-accent/30 hover:bg-surface-200 transition-all relative overflow-hidden"
                >
                  {/* Gradient overlay on hover */}
                  <div className="absolute inset-0 bg-gradient-to-br from-accent/0 to-magenta/0 group-hover:from-accent/5 group-hover:to-magenta/5 transition-all pointer-events-none" />
                  
                  <div className="relative z-10">
                    {/* Template Header */}
                    <div className="flex items-start gap-3 mb-2">
                      <span className="text-2xl flex-shrink-0">{template.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-white text-sm mb-1 group-hover:text-accent transition-colors">
                          {template.title}
                        </h3>
                        <p className="text-xs text-slate-400 overflow-hidden text-ellipsis" style={{
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical' as const,
                        }}>
                          {template.description}
                        </p>
                      </div>
                    </div>

                    {/* Category Badge */}
                    <div className="mt-3 flex items-center gap-2">
                      <span className="text-xs px-2 py-1 rounded-full bg-surface-200 text-slate-500 capitalize">
                        {template.category.replace('-', ' ')}
                      </span>
                    </div>
                  </div>
                </motion.button>
              ))}
            </AnimatePresence>
          </div>

          {/* Empty State */}
          {displayedTemplates.length === 0 && (
            <div className="text-center py-12">
              <p className="text-slate-400">No templates found in this category.</p>
            </div>
          )}

          {/* Footer */}
          <div className="mt-6 pt-4 border-t border-white/10">
            <p className="text-xs text-center text-slate-500">
              Select a template to automatically fill your prompt field. You can edit it before generating.
            </p>
          </div>
        </div>
      </Modal>
    </>
  );
};

