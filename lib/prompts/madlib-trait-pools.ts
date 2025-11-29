/**
 * Trait Pools for Mad-Lib Style Prompt Generator
 * 
 * Comprehensive pools of traits organized by category for
 * auto-filling and randomization in prompt templates
 */

export type TraitCategory = 
  | 'color' 
  | 'gradient' 
  | 'fabric' 
  | 'metal' 
  | 'material'
  | 'vfx_particle'
  | 'vfx_glow'
  | 'accessory_primary'
  | 'accessory_secondary'
  | 'gothic'
  | 'fantasy'
  | 'cyber'
  | 'celestial'
  | 'nature';

export interface TraitPool {
  category: TraitCategory;
  values: string[];
  description: string;
}

/**
 * Color Palette
 * Rich, vibrant colors for backgrounds, gradients, and accents
 */
export const COLOR_POOL: TraitPool = {
  category: 'color',
  description: 'Base colors for backgrounds and accents',
  values: [
    'black', 'crimson', 'deep purple', 'midnight blue', 'emerald green',
    'golden', 'silver', 'neon cyan', 'magenta', 'violet',
    'cobalt blue', 'ruby red', 'amber', 'platinum', 'jade',
    'cerulean', 'burgundy', 'charcoal', 'ivory', 'rose gold',
    'electric blue', 'lime green', 'peach', 'lavender', 'copper',
    'obsidian', 'sapphire', 'coral', 'mint', 'bronze',
  ],
};

/**
 * Gradient Combinations
 * Pre-defined gradient pairs for backgrounds
 */
export const GRADIENT_POOL: TraitPool = {
  category: 'gradient',
  description: 'Gradient color combinations',
  values: [
    'black-to-crimson', 'deep purple-to-midnight blue', 'emerald-to-cyan',
    'golden-to-amber', 'silver-to-platinum', 'neon cyan-to-magenta',
    'violet-to-pink', 'cobalt-to-navy', 'ruby-to-coral',
    'amber-to-copper', 'jade-to-mint', 'cerulean-to-sky',
    'burgundy-to-wine', 'charcoal-to-obsidian', 'ivory-to-pearl',
    'rose gold-to-copper', 'electric blue-to-cyan', 'sapphire-to-azure',
    'midnight-to-starlight', 'crimson-to-scarlet', 'violet-to-indigo',
  ],
};

/**
 * Fabric Types
 * Textile and clothing materials
 */
export const FABRIC_POOL: TraitPool = {
  category: 'fabric',
  description: 'Clothing and textile materials',
  values: [
    'silk', 'velvet', 'satin', 'leather', 'chainmail',
    'tulle', 'organza', 'brocade', 'damask', 'chiffon',
    'burlap', 'canvas', 'linen', 'corduroy', 'tweed',
    'mesh', 'latex', 'neoprene', 'microfiber', 'cashmere',
    'wool', 'cotton', 'denim', 'suede', 'fur',
  ],
};

/**
 * Metal Types
 * Metallic materials for armor, accessories, and accents
 */
export const METAL_POOL: TraitPool = {
  category: 'metal',
  description: 'Metallic materials for armor and accessories',
  values: [
    'gold', 'silver', 'platinum', 'bronze', 'copper',
    'iron', 'steel', 'chrome', 'brass', 'titanium',
    'adamantium', 'mythril', 'orichalcum', 'electrum', 'pewter',
    'nickel', 'aluminum', 'tungsten', 'palladium', 'osmium',
  ],
};

/**
 * Material Types
 * General materials for props, structures, and surfaces
 */
export const MATERIAL_POOL: TraitPool = {
  category: 'material',
  description: 'General materials for props and structures',
  values: [
    'crystal', 'glass', 'stone', 'wood', 'bone',
    'ceramic', 'porcelain', 'marble', 'granite', 'obsidian',
    'amber', 'jade', 'ivory', 'pearl', 'coral',
    'resin', 'plastic', 'rubber', 'foam', 'polymer',
  ],
};

/**
 * VFX Particle Types
 * Particle effects for magical and atmospheric elements
 */
export const VFX_PARTICLE_POOL: TraitPool = {
  category: 'vfx_particle',
  description: 'Particle effects and atmospheric elements',
  values: [
    'drifting petals', 'falling snowflakes', 'floating sparks',
    'glowing orbs', 'energy particles', 'smoke wisps',
    'stardust', 'embers', 'lightning bolts', 'aurora waves',
    'holographic pixels', 'neon particles', 'magical runes',
    'fireflies', 'aurora borealis', 'cosmic dust',
    'prismatic shards', 'liquid light', 'void tendrils',
    'solar flares', 'nebula clouds',
  ],
};

/**
 * VFX Glow Types
 * Glow and lighting effects
 */
export const VFX_GLOW_POOL: TraitPool = {
  category: 'vfx_glow',
  description: 'Glow and lighting effects',
  values: [
    'soft glow', 'pulsing light', 'neon aura', 'bioluminescent',
    'ethereal shimmer', 'radiant halo', 'inner light', 'starlight',
    'moonlight', 'sunlight', 'firelight', 'torchlight',
    'luminescent', 'phosphorescent', 'incandescent', 'fluorescent',
    'ambient glow', 'candlescent', 'lantern light', 'spotlight',
  ],
};

/**
 * Primary Accessories
 * Main accessories and props
 */
export const ACCESSORY_PRIMARY_POOL: TraitPool = {
  category: 'accessory_primary',
  description: 'Main accessories and props',
  values: [
    'sword', 'staff', 'wand', 'bow', 'gun',
    'shield', 'helmet', 'crown', 'mask', 'gloves',
    'cape', 'cloak', 'wings', 'horns', 'antlers',
    'tail', 'scarf', 'necklace', 'bracelet', 'ring',
  ],
};

/**
 * Secondary Accessories
 * Minor accessories and details
 */
export const ACCESSORY_SECONDARY_POOL: TraitPool = {
  category: 'accessory_secondary',
  description: 'Minor accessories and details',
  values: [
    'earring', 'piercing', 'tattoo', 'marking', 'gem',
    'feather', 'chain', 'buckle', 'button', 'zipper',
    'rivet', 'stud', 'spike', 'claw', 'fang',
    'pendant', 'charm', 'badge', 'patch', 'pin',
  ],
};

/**
 * Gothic Vocabulary
 * Dark, gothic aesthetic terms
 */
export const GOTHIC_POOL: TraitPool = {
  category: 'gothic',
  description: 'Gothic and dark aesthetic vocabulary',
  values: [
    'shadowy', 'misty', 'gloomy', 'ominous', 'eerie',
    'macabre', 'sepulchral', 'nocturnal', 'spectral', 'ghostly',
    'eldritch', 'arcane', 'esoteric', 'cryptic', 'mysterious',
    'sinister', 'foreboding', 'haunting', 'creepy', 'unsettling',
  ],
};

/**
 * Fantasy Vocabulary
 * High fantasy and magical terms
 */
export const FANTASY_POOL: TraitPool = {
  category: 'fantasy',
  description: 'Fantasy and magical vocabulary',
  values: [
    'enchanted', 'mystical', 'ethereal', 'celestial', 'divine',
    'magical', 'spellbound', 'bewitched', 'charmed', 'blessed',
    'legendary', 'mythical', 'ancient', 'primal', 'elemental',
    'transcendent', 'supernatural', 'otherworldly', 'cosmic', 'starlit',
  ],
};

/**
 * Cyberpunk Vocabulary
 * Futuristic and technological terms
 */
export const CYBER_POOL: TraitPool = {
  category: 'cyber',
  description: 'Cyberpunk and futuristic vocabulary',
  values: [
    'neon', 'holographic', 'digital', 'virtual', 'synthetic',
    'cybernetic', 'mechanical', 'robotic', 'automated', 'programmed',
    'glitched', 'pixelated', 'data-stream', 'binary', 'quantum',
    'nanotech', 'biotech', 'augmented', 'enhanced', 'upgraded',
  ],
};

/**
 * Celestial Vocabulary
 * Space and cosmic terms
 */
export const CELESTIAL_POOL: TraitPool = {
  category: 'celestial',
  description: 'Celestial and cosmic vocabulary',
  values: [
    'stellar', 'galactic', 'nebular', 'solar', 'lunar',
    'cosmic', 'astral', 'planetary', 'interstellar', 'stardust',
    'constellation', 'aurora', 'meteoric', 'cometary', 'eclipse',
    'supernova', 'quasar', 'pulsar', 'nebula', 'galaxy',
  ],
};

/**
 * Nature Vocabulary
 * Natural and organic terms
 */
export const NATURE_POOL: TraitPool = {
  category: 'nature',
  description: 'Nature and organic vocabulary',
  values: [
    'organic', 'natural', 'wild', 'untamed', 'primal',
    'floral', 'botanical', 'verdant', 'lush', 'blooming',
    'crystalline', 'mineral', 'geological', 'earthy', 'rocky',
    'flowing', 'streaming', 'cascading', 'drifting', 'waving',
  ],
};

/**
 * All trait pools mapped by category
 */
export const TRAIT_POOLS: Record<TraitCategory, TraitPool> = {
  color: COLOR_POOL,
  gradient: GRADIENT_POOL,
  fabric: FABRIC_POOL,
  metal: METAL_POOL,
  material: MATERIAL_POOL,
  vfx_particle: VFX_PARTICLE_POOL,
  vfx_glow: VFX_GLOW_POOL,
  accessory_primary: ACCESSORY_PRIMARY_POOL,
  accessory_secondary: ACCESSORY_SECONDARY_POOL,
  gothic: GOTHIC_POOL,
  fantasy: FANTASY_POOL,
  cyber: CYBER_POOL,
  celestial: CELESTIAL_POOL,
  nature: NATURE_POOL,
};

/**
 * Get a random value from a trait pool
 */
export function getRandomTrait(category: TraitCategory): string {
  const pool = TRAIT_POOLS[category];
  if (!pool || pool.values.length === 0) return '';
  return pool.values[Math.floor(Math.random() * pool.values.length)];
}

/**
 * Get multiple random values from a trait pool
 */
export function getRandomTraits(category: TraitCategory, count: number): string[] {
  const pool = TRAIT_POOLS[category];
  if (!pool || pool.values.length === 0) return [];
  
  const shuffled = [...pool.values].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

/**
 * Get all trait pools as an array
 */
export function getAllTraitPools(): TraitPool[] {
  return Object.values(TRAIT_POOLS);
}

/**
 * Search trait pools by partial match
 */
export function searchTraits(query: string, category?: TraitCategory): string[] {
  const pools = category ? [TRAIT_POOLS[category]] : Object.values(TRAIT_POOLS);
  const results: string[] = [];
  const lowerQuery = query.toLowerCase();
  
  pools.forEach(pool => {
    if (pool) {
      pool.values.forEach(value => {
        if (value.toLowerCase().includes(lowerQuery) && !results.includes(value)) {
          results.push(value);
        }
      });
    }
  });
  
  return results;
}

