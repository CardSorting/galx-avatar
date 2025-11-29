/**
 * Slot Extraction Logic for Mad-Lib Prompt Generator
 * 
 * Detects adjectives, materials, colors, effects, and objects in prompts
 * and converts them into structured tokens for template generation
 */

import { TRAIT_POOLS, type TraitCategory } from './madlib-trait-pools';

export type SlotType = 
  | 'COLOR_GRADIENT_1'
  | 'COLOR_GRADIENT_2'
  | 'COLOR_1'
  | 'COLOR_2'
  | 'MATERIAL_TYPE'
  | 'FABRIC_TYPE'
  | 'METAL_TYPE'
  | 'ACCESSORY_PRIMARY'
  | 'ACCESSORY_SECONDARY'
  | 'VFX_PARTICLE_TYPE'
  | 'VFX_GLOW_TYPE'
  | 'ADJECTIVE_GOTHIC'
  | 'ADJECTIVE_FANTASY'
  | 'ADJECTIVE_CYBER'
  | 'ADJECTIVE_CELESTIAL'
  | 'ADJECTIVE_NATURE'
  | 'PARTICLE_TYPE'
  | 'TEXTURE'
  | 'EFFECT_TYPE';

export interface ExtractedSlot {
  type: SlotType;
  originalText: string;
  position: { start: number; end: number };
  suggestedValue?: string;
}

export interface SlotPattern {
  type: SlotType;
  pattern: RegExp;
  category?: TraitCategory;
  extractor?: (match: RegExpMatchArray) => string;
}

/**
 * Pattern definitions for detecting different slot types
 */
const SLOT_PATTERNS: SlotPattern[] = [
  // Gradient patterns (e.g., "black-to-crimson", "deep purple to midnight blue")
  {
    type: 'COLOR_GRADIENT_1',
    pattern: /(\w+(?:\s+\w+)?)\s*-to-(\w+(?:\s+\w+)?)/gi,
    category: 'gradient',
    extractor: (match) => match[1],
  },
  {
    type: 'COLOR_GRADIENT_2',
    pattern: /(\w+(?:\s+\w+)?)\s*-to-(\w+(?:\s+\w+)?)/gi,
    category: 'gradient',
    extractor: (match) => match[2],
  },
  
  // Simple color patterns
  {
    type: 'COLOR_1',
    pattern: /\b(black|crimson|deep purple|midnight blue|emerald green|golden|silver|neon cyan|magenta|violet|cobalt blue|ruby red|amber|platinum|jade|cerulean|burgundy|charcoal|ivory|rose gold|electric blue|lime green|peach|lavender|copper|obsidian|sapphire|coral|mint|bronze)\b/gi,
    category: 'color',
  },
  
  // Material patterns
  {
    type: 'FABRIC_TYPE',
    pattern: /\b(silk|velvet|satin|leather|chainmail|tulle|organza|brocade|damask|chiffon|burlap|canvas|linen|corduroy|tweed|mesh|latex|neoprene|microfiber|cashmere|wool|cotton|denim|suede|fur)\b/gi,
    category: 'fabric',
  },
  {
    type: 'METAL_TYPE',
    pattern: /\b(gold|silver|platinum|bronze|copper|iron|steel|chrome|brass|titanium|adamantium|mythril|orichalcum|electrum|pewter|nickel|aluminum|tungsten|palladium|osmium)\b/gi,
    category: 'metal',
  },
  {
    type: 'MATERIAL_TYPE',
    pattern: /\b(crystal|glass|stone|wood|bone|ceramic|porcelain|marble|granite|obsidian|amber|jade|ivory|pearl|coral|resin|plastic|rubber|foam|polymer)\b/gi,
    category: 'material',
  },
  
  // VFX patterns
  {
    type: 'VFX_PARTICLE_TYPE',
    pattern: /\b(drifting petals|falling snowflakes|floating sparks|glowing orbs|energy particles|smoke wisps|stardust|embers|lightning bolts|aurora waves|holographic pixels|neon particles|magical runes|fireflies|aurora borealis|cosmic dust|prismatic shards|liquid light|void tendrils|solar flares|nebula clouds)\b/gi,
    category: 'vfx_particle',
  },
  {
    type: 'VFX_GLOW_TYPE',
    pattern: /\b(soft glow|pulsing light|neon aura|bioluminescent|ethereal shimmer|radiant halo|inner light|starlight|moonlight|sunlight|firelight|torchlight|luminescent|phosphorescent|incandescent|fluorescent|ambient glow|candlescent|lantern light|spotlight)\b/gi,
    category: 'vfx_glow',
  },
  
  // Accessory patterns
  {
    type: 'ACCESSORY_PRIMARY',
    pattern: /\b(sword|staff|wand|bow|gun|shield|helmet|crown|mask|gloves|cape|cloak|wings|horns|antlers|tail|scarf|necklace|bracelet|ring)\b/gi,
    category: 'accessory_primary',
  },
  {
    type: 'ACCESSORY_SECONDARY',
    pattern: /\b(earring|piercing|tattoo|marking|gem|feather|chain|buckle|button|zipper|rivet|stud|spike|claw|fang|pendant|charm|badge|patch|pin)\b/gi,
    category: 'accessory_secondary',
  },
  
  // Adjective patterns (contextual)
  {
    type: 'ADJECTIVE_GOTHIC',
    pattern: /\b(shadowy|misty|gloomy|ominous|eerie|macabre|sepulchral|nocturnal|spectral|ghostly|eldritch|arcane|esoteric|cryptic|mysterious|sinister|foreboding|haunting|creepy|unsettling)\b/gi,
    category: 'gothic',
  },
  {
    type: 'ADJECTIVE_FANTASY',
    pattern: /\b(enchanted|mystical|ethereal|celestial|divine|magical|spellbound|bewitched|charmed|blessed|legendary|mythical|ancient|primal|elemental|transcendent|supernatural|otherworldly|cosmic|starlit)\b/gi,
    category: 'fantasy',
  },
  {
    type: 'ADJECTIVE_CYBER',
    pattern: /\b(neon|holographic|digital|virtual|synthetic|cybernetic|mechanical|robotic|automated|programmed|glitched|pixelated|data-stream|binary|quantum|nanotech|biotech|augmented|enhanced|upgraded)\b/gi,
    category: 'cyber',
  },
  {
    type: 'ADJECTIVE_CELESTIAL',
    pattern: /\b(stellar|galactic|nebular|solar|lunar|cosmic|astral|planetary|interstellar|stardust|constellation|aurora|meteoric|cometary|eclipse|supernova|quasar|pulsar|nebula|galaxy)\b/gi,
    category: 'celestial',
  },
  {
    type: 'ADJECTIVE_NATURE',
    pattern: /\b(organic|natural|wild|untamed|primal|floral|botanical|verdant|lush|blooming|crystalline|mineral|geological|earthy|rocky|flowing|streaming|cascading|drifting|waving)\b/gi,
    category: 'nature',
  },
  
  // Generic patterns
  {
    type: 'PARTICLE_TYPE',
    pattern: /\b(petals|snowflakes|sparks|orbs|particles|wisps|dust|embers|bolts|waves|pixels|runes|fireflies|shards|tendrils|flares|clouds)\b/gi,
    category: 'vfx_particle',
  },
];

/**
 * Extract slots from input text
 */
export function extractSlots(input: string): ExtractedSlot[] {
  const slots: ExtractedSlot[] = [];
  const usedPositions = new Set<string>();
  
  // Process each pattern
  SLOT_PATTERNS.forEach(({ type, pattern, category, extractor }) => {
    const matches = Array.from(input.matchAll(pattern));
    
    matches.forEach(match => {
      if (!match.index && match.index !== 0) return;
      
      const start = match.index;
      const end = start + match[0].length;
      const positionKey = `${start}-${end}`;
      
      // Skip if position already used
      if (usedPositions.has(positionKey)) return;
      
      // Extract the text value
      let originalText = match[0];
      if (extractor) {
        originalText = extractor(match);
      }
      
      // Get suggested value from trait pool if category exists
      let suggestedValue: string | undefined;
      if (category) {
        const pool = TRAIT_POOLS[category];
        if (pool && pool.values.includes(originalText.toLowerCase())) {
          suggestedValue = originalText;
        }
      }
      
      slots.push({
        type,
        originalText,
        position: { start, end },
        suggestedValue,
      });
      
      usedPositions.add(positionKey);
    });
  });
  
  // Sort by position
  return slots.sort((a, b) => a.position.start - b.position.start);
}

/**
 * Convert text with slots to template format
 */
export function createTemplate(input: string, slots: ExtractedSlot[]): string {
  if (slots.length === 0) return input;
  
  // Sort slots by position (reverse order to avoid index shifting)
  const sortedSlots = [...slots].sort((a, b) => b.position.start - a.position.start);
  
  let template = input;
  
  // Replace from end to beginning to preserve positions
  sortedSlots.forEach(slot => {
    const before = template.substring(0, slot.position.start);
    const after = template.substring(slot.position.end);
    template = before + `{${slot.type}}` + after;
  });
  
  return template;
}

/**
 * Parse template back to extract slot definitions
 */
export function parseTemplate(template: string): Array<{ type: SlotType; position: number }> {
  const slotRegex = /\{([A-Z_]+)\}/g;
  const slots: Array<{ type: SlotType; position: number }> = [];
  let match;
  
  while ((match = slotRegex.exec(template)) !== null) {
    if (match.index !== null) {
      slots.push({
        type: match[1] as SlotType,
        position: match.index,
      });
    }
  }
  
  return slots;
}

/**
 * Fill template slots with values
 */
export function fillTemplate(template: string, values: Record<SlotType, string>): string {
  let filled = template;
  
  Object.entries(values).forEach(([slotType, value]) => {
    const regex = new RegExp(`\\{${slotType}\\}`, 'g');
    filled = filled.replace(regex, value || `{${slotType}}`);
  });
  
  return filled;
}

