'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/Button';
import { 
  generateTemplate, 
  generateStructuredTemplate,
  fillTemplateWithValues,
  type TemplateOutput,
} from '@/lib/prompts/madlib-template-generator';
import { extractSlots, parseTemplate, type SlotType } from '@/lib/prompts/madlib-slot-extractor';
import { getRandomTrait, TRAIT_POOLS, type TraitCategory } from '@/lib/prompts/madlib-trait-pools';
import { track } from '@/lib/analytics';

type InputMode = 'raw' | 'structured';

interface MadLibPromptGeneratorProps {
  initialPrompt?: string;
  onGenerate: (finalPrompt: string) => void;
  disabled?: boolean;
}

/**
 * Dream-Builder Prompt Generator Component
 * 
 * Converts structured design descriptions into modular, fill-in-the-blank
 * prompt templates with auto-filling, randomization, and export capabilities.
 */
export const MadLibPromptGenerator: React.FC<MadLibPromptGeneratorProps> = ({
  initialPrompt = '',
  onGenerate,
  disabled = false,
}) => {
  const [inputMode, setInputMode] = useState<InputMode>('raw');
  const [rawInput, setRawInput] = useState(initialPrompt);
  
  // Structured input sections
  const [sections, setSections] = useState({
    background: '',
    costume: '',
    accessories: {
      primary: '',
      secondary: '',
      micro: '',
      materials: '',
    },
    vfx: '',
    sfx: '',
    additional: '',
  });
  
  const [template, setTemplate] = useState<TemplateOutput | null>(null);
  const [slotValues, setSlotValues] = useState<Partial<Record<SlotType, string>>>({});
  const [filledPrompt, setFilledPrompt] = useState<string>('');

  // Generate template from input
  const handleGenerateTemplate = useCallback(() => {
    let output: TemplateOutput;
    
    if (inputMode === 'raw') {
      output = generateTemplate(rawInput);
    } else {
      output = generateStructuredTemplate(sections);
    }
    
    setTemplate(output);
    
    // Initialize slot values with original text for easier editing
    const initialValues: Partial<Record<SlotType, string>> = {};
    output.slots.forEach(slot => {
      initialValues[slot.type] = slot.originalText || '';
    });
    setSlotValues(initialValues);
    
    // Immediately update filled prompt with original values
    const templateStr = output.humanReadable.split('\n').filter(line => 
      !line.match(/^(BACKGROUND|COSTUME|ACCESSORIES|VFX|SFX|ADDITIONAL):/i)
    ).join(' ').trim();
    
    const initialFilled = fillTemplateWithValues(templateStr, initialValues);
    setFilledPrompt(initialFilled);
    
    track('madlib_template_generated', {
      input_mode: inputMode,
      slot_count: output.slots.length,
    });
  }, [inputMode, rawInput, sections]);

  // Update filled prompt when slot values change
  const updateFilledPrompt = useCallback((values: Partial<Record<SlotType, string>>) => {
    if (!template) return;
    
    const templateStr = template.humanReadable.split('\n').filter(line => 
      !line.match(/^(BACKGROUND|COSTUME|ACCESSORIES|VFX|SFX|ADDITIONAL):/i)
    ).join(' ').trim();
    
    const filled = fillTemplateWithValues(templateStr, values);
    setFilledPrompt(filled);
  }, [template]);

  // Handle slot value change
  const handleSlotChange = useCallback((slotType: SlotType, value: string) => {
    const newValues = { ...slotValues, [slotType]: value };
    setSlotValues(newValues);
    updateFilledPrompt(newValues);
  }, [slotValues, updateFilledPrompt]);

  // Randomize all slots
  const handleRandomizeAll = useCallback(() => {
    if (!template) return;
    
    const newValues: Partial<Record<SlotType, string>> = {};
    
    template.slots.forEach(slot => {
      // Determine category from slot type
      const category = getCategoryFromSlotType(slot.type);
      if (category) {
        newValues[slot.type] = getRandomTrait(category);
      }
    });
    
    setSlotValues(newValues);
    updateFilledPrompt(newValues);
    
    track('madlib_randomized_all');
  }, [template, updateFilledPrompt]);

  // Randomize single slot
  const handleRandomizeSlot = useCallback((slotType: SlotType) => {
    const category = getCategoryFromSlotType(slotType);
    if (category) {
      const newValues = { ...slotValues, [slotType]: getRandomTrait(category) };
      setSlotValues(newValues);
      updateFilledPrompt(newValues);
    }
  }, [slotValues, updateFilledPrompt]);

  // Copy to clipboard
  const handleCopy = useCallback(async () => {
    const textToCopy = filledPrompt || template?.humanReadable || '';
    if (!textToCopy) return;
    
    await navigator.clipboard.writeText(textToCopy);
    track('madlib_copied', { format: 'text' });
  }, [filledPrompt, template]);

  // Use the filled prompt
  const handleUsePrompt = useCallback(() => {
    const promptToUse = filledPrompt || template?.humanReadable || '';
    if (promptToUse) {
      onGenerate(promptToUse);
      track('madlib_prompt_used');
    }
  }, [filledPrompt, template, onGenerate]);

  // Get category from slot type
  const getCategoryFromSlotType = (slotType: SlotType): TraitCategory | null => {
    if (slotType.startsWith('COLOR')) {
      return slotType.includes('GRADIENT') ? 'gradient' : 'color';
    } else if (slotType.includes('FABRIC')) {
      return 'fabric';
    } else if (slotType.includes('METAL')) {
      return 'metal';
    } else if (slotType.includes('MATERIAL')) {
      return 'material';
    } else if (slotType.includes('VFX_PARTICLE') || slotType.includes('PARTICLE')) {
      return 'vfx_particle';
    } else if (slotType.includes('VFX_GLOW')) {
      return 'vfx_glow';
    } else if (slotType.includes('ACCESSORY_PRIMARY')) {
      return 'accessory_primary';
    } else if (slotType.includes('ACCESSORY_SECONDARY')) {
      return 'accessory_secondary';
    } else if (slotType.includes('GOTHIC')) {
      return 'gothic';
    } else if (slotType.includes('FANTASY')) {
      return 'fantasy';
    } else if (slotType.includes('CYBER')) {
      return 'cyber';
    } else if (slotType.includes('CELESTIAL')) {
      return 'celestial';
    } else if (slotType.includes('NATURE')) {
      return 'nature';
    }
    return null;
  };

  return (
    <div className="w-full space-y-6">
      {/* Input Mode Toggle */}
      <div className="flex items-center gap-2 p-1 bg-surface-100 rounded-lg border border-white/10">
        <button
          onClick={() => setInputMode('raw')}
          disabled={disabled}
          className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-all ${
            inputMode === 'raw'
              ? 'bg-accent/20 text-accent border border-accent/30'
              : 'text-slate-400 hover:text-white'
          } disabled:opacity-50`}
        >
          Raw Text
        </button>
        <button
          onClick={() => setInputMode('structured')}
          disabled={disabled}
          className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-all ${
            inputMode === 'structured'
              ? 'bg-accent/20 text-accent border border-accent/30'
              : 'text-slate-400 hover:text-white'
          } disabled:opacity-50`}
        >
          Structured Sections
        </button>
      </div>

      {/* Input Area */}
      {inputMode === 'raw' ? (
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-400 mb-2">
              Enter your prompt description
            </label>
            <textarea
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              disabled={disabled}
              placeholder="e.g., Soft black-to-crimson gradient with drifting petals..."
              className="w-full h-32 input resize-none"
            />
          </div>
          <Button
            onClick={handleGenerateTemplate}
            disabled={disabled || !rawInput.trim()}
            variant="secondary"
            size="md"
            className="w-full"
          >
            Generate Template
          </Button>
        </div>
      ) : (
        <StructuredInputSections
          sections={sections}
          onChange={setSections}
          disabled={disabled}
          onGenerate={handleGenerateTemplate}
        />
      )}

      {/* Template Output */}
      {template && (
        <TemplateDisplay
          template={template}
          slotValues={slotValues}
          filledPrompt={filledPrompt}
          onSlotChange={handleSlotChange}
          onRandomizeAll={handleRandomizeAll}
          onRandomizeSlot={handleRandomizeSlot}
          onCopy={handleCopy}
          onUsePrompt={handleUsePrompt}
          disabled={disabled}
        />
      )}
    </div>
  );
};

/**
 * Structured Input Sections Component
 */
type StructuredSections = {
  background: string;
  costume: string;
  accessories: {
    primary: string;
    secondary: string;
    micro: string;
    materials: string;
  };
  vfx: string;
  sfx: string;
  additional: string;
};

interface StructuredInputSectionsProps {
  sections: StructuredSections;
  onChange: (sections: StructuredSections) => void;
  disabled?: boolean;
  onGenerate: () => void;
}

const StructuredInputSections: React.FC<StructuredInputSectionsProps> = ({
  sections,
  onChange,
  disabled,
  onGenerate,
}) => {
  const updateSection = (key: string, value: string) => {
    if (key.startsWith('accessories.')) {
      const accKey = key.split('.')[1] as keyof typeof sections.accessories;
      onChange({
        ...sections,
        accessories: {
          ...sections.accessories,
          [accKey]: value,
        },
      });
    } else {
      onChange({
        ...sections,
        [key]: value,
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <SectionInput
          label="Background"
          value={sections.background}
          onChange={(v) => updateSection('background', v)}
          disabled={disabled}
          placeholder="e.g., Soft black-to-crimson gradient with drifting petals"
        />
        <SectionInput
          label="Costume / Outfit"
          value={sections.costume}
          onChange={(v) => updateSection('costume', v)}
          disabled={disabled}
          placeholder="e.g., Velvet robes with silver trim"
        />
      </div>

      <div className="glass rounded-xl p-4 border border-white/10">
        <h4 className="text-sm font-semibold text-white mb-3">Accessories</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <SectionInput
            label="Primary"
            value={sections.accessories.primary}
            onChange={(v) => updateSection('accessories.primary', v)}
            disabled={disabled}
            placeholder="e.g., Crown with crystal gems"
            small
          />
          <SectionInput
            label="Secondary"
            value={sections.accessories.secondary}
            onChange={(v) => updateSection('accessories.secondary', v)}
            disabled={disabled}
            placeholder="e.g., Silver necklace"
            small
          />
          <SectionInput
            label="Micro"
            value={sections.accessories.micro}
            onChange={(v) => updateSection('accessories.micro', v)}
            disabled={disabled}
            placeholder="e.g., Small earrings"
            small
          />
          <SectionInput
            label="Materials"
            value={sections.accessories.materials}
            onChange={(v) => updateSection('accessories.materials', v)}
            disabled={disabled}
            placeholder="e.g., Gold and silver"
            small
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <SectionInput
          label="VFX / SFX"
          value={sections.vfx}
          onChange={(v) => updateSection('vfx', v)}
          disabled={disabled}
          placeholder="e.g., Glowing particles, soft aura"
        />
        <SectionInput
          label="Additional Elements"
          value={sections.additional}
          onChange={(v) => updateSection('additional', v)}
          disabled={disabled}
          placeholder="e.g., Mystical symbols floating"
        />
      </div>

      <Button
        onClick={onGenerate}
        disabled={disabled || (!sections.background && !sections.costume)}
        variant="secondary"
        size="md"
        className="w-full"
      >
        Generate Template
      </Button>
    </div>
  );
};

/**
 * Section Input Component
 */
interface SectionInputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  small?: boolean;
}

const SectionInput: React.FC<SectionInputProps> = ({
  label,
  value,
  onChange,
  disabled,
  placeholder,
  small = false,
}) => {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-400 mb-1.5">
        {label}
      </label>
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder={placeholder}
        className={`w-full input resize-none ${small ? 'h-20' : 'h-24'}`}
      />
    </div>
  );
};

/**
 * Template Display Component
 */
interface TemplateDisplayProps {
  template: TemplateOutput;
  slotValues: Partial<Record<SlotType, string>>;
  filledPrompt: string;
  onSlotChange: (slotType: SlotType, value: string) => void;
  onRandomizeAll: () => void;
  onRandomizeSlot: (slotType: SlotType) => void;
  onCopy: () => void;
  onUsePrompt: () => void;
  disabled?: boolean;
}

const TemplateDisplay: React.FC<TemplateDisplayProps> = ({
  template,
  slotValues,
  filledPrompt,
  onSlotChange,
  onRandomizeAll,
  onRandomizeSlot,
  onCopy,
  onUsePrompt,
  disabled,
}) => {
  const hasFilledValues = Object.values(slotValues).some(v => v && v.trim() !== '');
  const previewText = filledPrompt || template.humanReadable;

  return (
    <div className="space-y-6">
      {/* Template Overview */}
      <div className="glass rounded-xl p-4 border border-white/10">
        <div className="flex items-center justify-between mb-3">
          <label className="block text-sm font-semibold text-white">
            Generated Template
          </label>
          <div className="flex items-center gap-2">
            <Button
              onClick={onRandomizeAll}
              disabled={disabled}
              variant="ghost"
              size="sm"
              leftIcon={<span>🎲</span>}
            >
              Randomize All
            </Button>
            <button
              onClick={onCopy}
              disabled={disabled || !previewText}
              className="px-3 py-1.5 text-xs bg-surface-100 hover:bg-surface-200 border border-white/10 rounded-lg text-slate-400 hover:text-white transition-all disabled:opacity-50 flex items-center gap-1.5"
              title="Copy prompt"
            >
              <span>📋</span>
              Copy
            </button>
          </div>
        </div>
        <div className="p-3 bg-surface-50 rounded-lg border border-white/5">
          <pre className="text-xs text-slate-300 whitespace-pre-wrap font-mono">
            {template.humanReadable}
          </pre>
        </div>
      </div>

      {/* Slot Fillers */}
      {template.slots.length > 0 && (
        <div className="glass rounded-xl p-4 border border-white/10">
          <div className="flex items-center justify-between mb-3">
            <label className="block text-sm font-semibold text-white">
              Fill in the Blanks
            </label>
            <span className="text-xs text-slate-400">
              {Object.values(slotValues).filter(v => v && v.trim() !== '').length} / {template.slots.length} filled
            </span>
          </div>
          <div className="space-y-3">
            {template.slots.map((slot, index) => (
              <SlotInput
                key={`${slot.type}-${index}`}
                slot={slot}
                value={slotValues[slot.type] || ''}
                onChange={(value) => onSlotChange(slot.type, value)}
                onRandomize={() => onRandomizeSlot(slot.type)}
                disabled={disabled}
              />
            ))}
          </div>
        </div>
      )}

      {/* Live Preview */}
      <div className="glass rounded-xl p-4 border border-white/10">
        <div className="flex items-center justify-between mb-3">
          <label className="block text-sm font-semibold text-white">
            Live Preview
          </label>
          {hasFilledValues && (
            <span className="text-xs px-2 py-1 bg-accent/20 text-accent rounded-full border border-accent/30">
              Ready
            </span>
          )}
        </div>
        <div className="p-4 bg-gradient-to-br from-surface-50 to-surface-100 rounded-lg border border-white/10 min-h-[80px]">
          <p className="text-sm text-white whitespace-pre-wrap leading-relaxed">
            {previewText}
          </p>
        </div>
      </div>

      {/* Primary Action Button */}
      <Button
        onClick={onUsePrompt}
        disabled={disabled || !filledPrompt}
        variant="gradient"
        size="lg"
        className="w-full shadow-glow"
      >
        ✨ Apply This Prompt
      </Button>
    </div>
  );
};

/**
 * Slot Input Component
 */
interface SlotInputProps {
  slot: { type: SlotType; originalText: string };
  value: string;
  onChange: (value: string) => void;
  onRandomize: () => void;
  disabled?: boolean;
}

const SlotInput: React.FC<SlotInputProps> = ({
  slot,
  value,
  onChange,
  onRandomize,
  disabled,
}) => {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1">
        <label className="block text-xs text-slate-400 mb-1">
          {slot.type.replace(/_/g, ' ')}
        </label>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          placeholder={slot.originalText}
          className="w-full input text-sm"
        />
      </div>
      <button
        onClick={onRandomize}
        disabled={disabled}
        className="mt-6 px-3 py-2 text-xs bg-surface-100 hover:bg-surface-200 border border-white/10 rounded-lg text-slate-400 hover:text-white transition-all disabled:opacity-50"
        title="Randomize"
      >
        🎲
      </button>
    </div>
  );
};

