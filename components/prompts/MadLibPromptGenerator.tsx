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

  // Determine current step for progress indicator
  const currentStep = template ? 2 : 1;

  return (
    <div className="w-full space-y-6">
      {/* Step Indicator */}
      <div className="flex items-center gap-4 mb-2">
        <div className="flex items-center gap-2 flex-1">
          <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-semibold transition-all ${
            currentStep >= 1 
              ? 'bg-accent/20 text-accent border-2 border-accent/30' 
              : 'bg-surface-100 text-slate-400 border-2 border-white/10'
          }`}>
            {template ? '✓' : '1'}
          </div>
          <div className="flex-1 h-0.5 bg-white/10">
            <div className={`h-full transition-all ${currentStep >= 2 ? 'bg-accent w-full' : 'bg-transparent w-0'}`} />
          </div>
          <div className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-semibold transition-all ${
            currentStep >= 2 
              ? 'bg-accent/20 text-accent border-2 border-accent/30' 
              : 'bg-surface-100 text-slate-400 border-2 border-white/10'
          }`}>
            2
          </div>
        </div>
        <div className="text-xs text-slate-400">
          {currentStep === 1 ? 'Step 1: Create Template' : 'Step 2: Customize & Apply'}
        </div>
      </div>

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
          title="Enter your description as free-form text"
        >
          Quick Input
        </button>
        <button
          onClick={() => setInputMode('structured')}
          disabled={disabled}
          className={`flex-1 px-4 py-2 rounded-md text-sm font-medium transition-all ${
            inputMode === 'structured'
              ? 'bg-accent/20 text-accent border border-accent/30'
              : 'text-slate-400 hover:text-white'
          } disabled:opacity-50`}
          title="Organize your description by sections"
        >
          Organized Sections
        </button>
      </div>

      {/* Input Area */}
      {!template && (
        <div className="glass rounded-xl p-5 border border-white/10">
          <div className="mb-3 flex items-start justify-between">
            <div>
              <label className="block text-sm font-semibold text-white mb-1">
                {inputMode === 'raw' ? 'Describe Your Vision' : 'Build Your Character'}
              </label>
              <p className="text-xs text-slate-400">
                {inputMode === 'raw' 
                  ? 'Describe your character in any way you like -  automatically extract the key elements'
                  : 'Fill in the sections below to create a structured description'}
              </p>
            </div>
          </div>

          {inputMode === 'raw' ? (
            <div className="space-y-4">
              <textarea
                value={rawInput}
                onChange={(e) => setRawInput(e.target.value)}
                disabled={disabled}
                placeholder="Example: A mystical forest elf with luminescent green eyes, wearing iridescent silk robes, standing in a soft black-to-crimson gradient background with drifting petals and ethereal shimmer..."
                className="w-full h-32 input resize-none text-sm"
              />
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>💡</span>
                <span>Tip: Include colors, materials, accessories, and effects for best results</span>
              </div>
              <Button
                onClick={handleGenerateTemplate}
                disabled={disabled || !rawInput.trim()}
                variant="gradient"
                size="md"
                className="w-full"
              >
                ✨ Generate Template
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
        </div>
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
      {/* Success Message */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass rounded-xl p-4 border border-accent/30 bg-accent/5"
      >
        <div className="flex items-start gap-3">
          <span className="text-xl">✨</span>
          <div className="flex-1">
            <p className="text-sm font-semibold text-white mb-1">Template Generated Successfully!</p>
            <p className="text-xs text-slate-400">
              We've extracted {template.slots.length} customizable elements. Fill them in below or randomize for instant inspiration.
            </p>
          </div>
        </div>
      </motion.div>

      {/* Template Overview */}
      <div className="glass rounded-xl p-4 border border-white/10">
        <div className="flex items-center justify-between mb-3">
          <div>
            <label className="block text-sm font-semibold text-white mb-0.5">
              Your Template Structure
            </label>
            <p className="text-xs text-slate-400">
              Elements in <span className="text-accent font-mono">{`{BRACKETS}`}</span> can be customized below
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              onClick={onRandomizeAll}
              disabled={disabled}
              variant="ghost"
              size="sm"
              leftIcon={<span>🎲</span>}
              title="Fill all slots with random values from our curated pools"
            >
              Randomize All
            </Button>
            <button
              onClick={onCopy}
              disabled={disabled || !previewText}
              className="px-3 py-1.5 text-xs bg-surface-100 hover:bg-surface-200 border border-white/10 rounded-lg text-slate-400 hover:text-white transition-all disabled:opacity-50 flex items-center gap-1.5"
              title="Copy the final prompt to clipboard"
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
            <div>
              <label className="block text-sm font-semibold text-white mb-0.5">
                Customize Each Element
              </label>
              <p className="text-xs text-slate-400">
                Edit the values below or click 🎲 to randomize from curated options
              </p>
            </div>
            <div className="px-2 py-1 rounded-full bg-surface-100 border border-white/10">
              <span className="text-xs font-medium text-slate-400">
                {Object.values(slotValues).filter(v => v && v.trim() !== '').length} / {template.slots.length}
              </span>
            </div>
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
                index={index}
                total={template.slots.length}
              />
            ))}
          </div>
        </div>
      )}

      {/* Live Preview */}
      <div className="glass rounded-xl p-4 border border-white/10">
        <div className="flex items-center justify-between mb-3">
          <div>
            <label className="block text-sm font-semibold text-white mb-0.5">
              Live Preview
            </label>
            <p className="text-xs text-slate-400">
              See your final prompt update in real-time as you make changes
            </p>
          </div>
          {hasFilledValues && (
            <span className="text-xs px-2 py-1 bg-accent/20 text-accent rounded-full border border-accent/30 font-medium">
              ✓ Ready
            </span>
          )}
        </div>
        <div className="p-4 bg-gradient-to-br from-surface-50 to-surface-100 rounded-lg border border-white/10 min-h-[80px] relative overflow-hidden">
          <div className="absolute top-2 right-2 text-xs text-slate-500 font-mono">
            {previewText.split(' ').length} words
          </div>
          <p className="text-sm text-white whitespace-pre-wrap leading-relaxed pr-12">
            {previewText}
          </p>
        </div>
      </div>

      {/* Primary Action Button */}
      <div className="space-y-2">
        <Button
          onClick={onUsePrompt}
          disabled={disabled || !filledPrompt}
          variant="gradient"
          size="lg"
          className="w-full shadow-glow"
        >
          ✨ Apply This Prompt
        </Button>
        {!filledPrompt && (
          <p className="text-xs text-center text-slate-500">
            Fill in at least one element above to enable
          </p>
        )}
      </div>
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
  index?: number;
  total?: number;
}

const SlotInput: React.FC<SlotInputProps> = ({
  slot,
  value,
  onChange,
  onRandomize,
  disabled,
  index = 0,
  total = 0,
}) => {
  const hasValue = value && value.trim() !== '';
  const slotTypeLabel = slot.type.replace(/_/g, ' ').toLowerCase();
  
  return (
    <div className="group relative p-3 rounded-lg border border-white/10 hover:border-accent/20 transition-all bg-surface-50/50">
      <div className="flex items-start gap-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1.5">
            <label className="block text-xs font-medium text-white">
              {slot.type.replace(/_/g, ' ')}
            </label>
            {hasValue && (
              <span className="text-xs text-accent">✓</span>
            )}
          </div>
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            placeholder={slot.originalText || `Enter ${slotTypeLabel}...`}
            className="w-full input text-sm bg-surface-100 border-white/10 focus:border-accent/30"
          />
          <p className="text-xs text-slate-500 mt-1">
            Original: <span className="text-slate-400 italic">{slot.originalText}</span>
          </p>
        </div>
        <button
          onClick={onRandomize}
          disabled={disabled}
          className="mt-6 px-3 py-2 text-xs bg-surface-100 hover:bg-accent/20 hover:border-accent/30 border border-white/10 rounded-lg text-slate-400 hover:text-accent transition-all disabled:opacity-50 flex items-center gap-1"
          title={`Get a random ${slotTypeLabel} from curated options`}
        >
          <span>🎲</span>
          <span className="hidden sm:inline">Random</span>
        </button>
      </div>
    </div>
  );
};

