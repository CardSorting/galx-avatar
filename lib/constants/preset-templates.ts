/**
 * Curated preset character templates for avatar generation
 * These templates provide users with inspiring starting points
 * for creating unique avatars without needing to craft detailed prompts
 */

export interface PresetTemplate {
  id: string;
  title: string;
  description: string;
  prompt: string;
  category: 'fantasy' | 'sci-fi' | 'nature' | 'mystical' | 'adventure' | 'cyberpunk';
  emoji: string;
}

export const PRESET_TEMPLATES: PresetTemplate[] = [
  // Fantasy
  {
    id: 'ethereal-elf',
    title: 'Ethereal Forest Elf',
    description: 'A mystical forest dweller with natural magic',
    prompt: 'An ethereal forest elf with pointed ears, luminescent green eyes, and flowing silver hair adorned with living flowers and vines. Wearing iridescent leaves as clothing that shimmer in sunlight',
    category: 'fantasy',
    emoji: '🧝',
  },
  {
    id: 'dragon-mage',
    title: 'Dragon Mage',
    description: 'A powerful sorcerer with draconic heritage',
    prompt: 'A wise dragon mage with scales along the arms and glowing amber eyes. Wearing ornate robes with draconic patterns, holding a staff topped with a crystallized dragon heart',
    category: 'fantasy',
    emoji: '🐉',
  },
  {
    id: 'crystal-warden',
    title: 'Crystal Warden',
    description: 'Guardian of ancient crystalline formations',
    prompt: 'A crystal warden with translucent skin revealing inner crystalline structures. Wearing armor made of living geodes that pulse with soft light, eyes like cut diamonds',
    category: 'fantasy',
    emoji: '💎',
  },
  {
    id: 'phoenix-sage',
    title: 'Phoenix Sage',
    description: 'Ancient being reborn in flames',
    prompt: 'A phoenix sage with feather-like hair that glows with inner fire. Wearing robes that shift between ember and ash, with eyes that burn like coals and golden skin marked with flame patterns',
    category: 'fantasy',
    emoji: '🔥',
  },

  // Sci-Fi
  {
    id: 'cyber-samurai',
    title: 'Cyber Samurai',
    description: 'Blade master of the digital age',
    prompt: 'A cyberpunk samurai with glowing neon katana and chrome implants. Wearing a fusion of traditional armor and tech, with holographic cherry blossoms floating around',
    category: 'sci-fi',
    emoji: '⚔️',
  },
  {
    id: 'quantum-explorer',
    title: 'Quantum Explorer',
    description: 'Navigator between dimensions',
    prompt: 'A quantum explorer with skin that shows glimpses of other dimensions. Wearing a suit made of light-bending material that shifts colors, with eyes that display star maps',
    category: 'sci-fi',
    emoji: '🌌',
  },
  {
    id: 'neon-cyborg',
    title: 'Neon Cyborg',
    description: 'Human-machine hybrid with vibrant tech',
    prompt: 'A neon cyborg with bioluminescent circuits visible through translucent skin panels. Half of the face is elegant tech, the other half human, with glowing blue veins',
    category: 'sci-fi',
    emoji: '🤖',
  },
  {
    id: 'space-pirate',
    title: 'Space Pirate',
    description: 'Rogue captain of the stars',
    prompt: 'A space pirate with a mechanical eye that scans constellations. Wearing a weathered jacket with cosmic patches, wielding a plasma saber, with scars that glow faintly',
    category: 'sci-fi',
    emoji: '🏴‍☠️',
  },

  // Nature
  {
    id: 'forest-spirit',
    title: 'Forest Spirit',
    description: 'Guardian of ancient woodlands',
    prompt: 'An ethereal forest spirit with antlers made of moonlight and bark-like skin. Flowing moss for hair, flowers blooming along the arms, with eyes like deep pools reflecting the forest',
    category: 'nature',
    emoji: '🌲',
  },
  {
    id: 'ocean-siren',
    title: 'Ocean Siren',
    description: 'Mystical being of the deep',
    prompt: 'An ocean siren with iridescent scales on the shoulders and bioluminescent patterns on the skin. Hair like flowing water with coral accents, eyes that shift like ocean depths',
    category: 'nature',
    emoji: '🌊',
  },
  {
    id: 'storm-harbinger',
    title: 'Storm Harbinger',
    description: 'Master of wind and lightning',
    prompt: 'A storm harbinger with hair that moves like clouds and crackles with static electricity. Wearing robes that billow with invisible wind, skin marked with lightning scars that glow',
    category: 'nature',
    emoji: '⚡',
  },
  {
    id: 'desert-nomad',
    title: 'Desert Nomad',
    description: 'Wanderer of endless dunes',
    prompt: 'A desert nomad with sun-kissed skin and eyes like mirages. Wearing flowing robes the color of sand and sunset, with jewelry made of ancient brass and precious stones',
    category: 'nature',
    emoji: '🏜️',
  },

  // Mystical
  {
    id: 'cosmic-being',
    title: 'Cosmic Being',
    description: 'Entity made of stardust and galaxies',
    prompt: 'A cosmic being made of galaxies and stardust. The body contains swirling nebulae, stars for eyes, and hair that flows like the Milky Way. Constellations map across the skin',
    category: 'mystical',
    emoji: '✨',
  },
  {
    id: 'shadow-weaver',
    title: 'Shadow Weaver',
    description: 'Master of darkness and light',
    prompt: 'A shadow weaver with skin that shifts between light and void. One side bright as day, the other dark as night, with the ability to manipulate shadows as living things',
    category: 'mystical',
    emoji: '🌙',
  },
  {
    id: 'time-keeper',
    title: 'Time Keeper',
    description: 'Guardian of temporal flows',
    prompt: 'A time keeper with clockwork mechanisms visible through translucent skin. Gears turning in the eyes, wearing robes that show different eras, with an hourglass pendant that flows upward',
    category: 'mystical',
    emoji: '⏰',
  },
  {
    id: 'dream-walker',
    title: 'Dream Walker',
    description: 'Navigator of the realm of dreams',
    prompt: 'A dream walker with ethereal form that seems half-real. Colors shift like a dream, wearing flowing robes made of starlight and memories, with eyes that reflect sleeping worlds',
    category: 'mystical',
    emoji: '💭',
  },

  // Adventure
  {
    id: 'steampunk-captain',
    title: 'Steampunk Captain',
    description: 'Master of the skies and steam',
    prompt: 'A steampunk airship captain with brass goggles and a mechanical arm with intricate gears. Wearing a leather coat with brass buttons and a top hat with a small working propeller',
    category: 'adventure',
    emoji: '✈️',
  },
  {
    id: 'treasure-hunter',
    title: 'Treasure Hunter',
    description: 'Seeker of ancient artifacts',
    prompt: 'A treasure hunter with an eye patch and a map tattooed on the arm. Wearing explorer gear with tools, a compass that glows, and boots worn from countless adventures',
    category: 'adventure',
    emoji: '🗺️',
  },
  {
    id: 'dragon-rider',
    title: 'Dragon Rider',
    description: 'Bonded with a majestic dragon',
    prompt: 'A dragon rider with scales embedded in the skin from the bond. Wearing armor made from dragon scales, carrying a lance, with eyes that share the same fire as their mount',
    category: 'adventure',
    emoji: '🐲',
  },
  {
    id: 'wasteland-survivor',
    title: 'Wasteland Survivor',
    description: 'Resilient survivor of the post-apocalypse',
    prompt: 'A post-apocalyptic survivor with makeshift armor pieced together from salvaged materials. Scars tell stories of survival, with a friendly robot companion visible in the background',
    category: 'adventure',
    emoji: '🛡️',
  },

  // Cyberpunk
  {
    id: 'neon-ninja',
    title: 'Neon Ninja',
    description: 'Shadow warrior of the neon streets',
    prompt: 'A neon ninja with holographic mask that displays shifting patterns. Wearing sleek dark armor with neon accents, weapons that glow with energy, moving like liquid shadow',
    category: 'cyberpunk',
    emoji: '🥷',
  },
  {
    id: 'data-ghost',
    title: 'Data Ghost',
    description: 'Digital entity in physical form',
    prompt: 'A data ghost with a body that flickers between physical and digital. Pixels visible at the edges, code running across the skin like tattoos, with a glitchy, ethereal presence',
    category: 'cyberpunk',
    emoji: '👻',
  },
  {
    id: 'hologram-dancer',
    title: 'Hologram Dancer',
    description: 'Performer of light and motion',
    prompt: 'A hologram dancer with limbs that trail light particles. Body made of colorful holographic projections, wearing a tech-enhanced outfit that responds to movement with visual effects',
    category: 'cyberpunk',
    emoji: '💃',
  },
];

/**
 * Get templates by category
 */
export const getTemplatesByCategory = (category: PresetTemplate['category']): PresetTemplate[] => {
  return PRESET_TEMPLATES.filter(template => template.category === category);
};

/**
 * Get all unique categories
 */
export const getAllCategories = (): PresetTemplate['category'][] => {
  const categories = PRESET_TEMPLATES.map(t => t.category);
  return Array.from(new Set(categories)) as PresetTemplate['category'][];
};

/**
 * Get template by ID
 */
export const getTemplateById = (id: string): PresetTemplate | undefined => {
  return PRESET_TEMPLATES.find(template => template.id === id);
};

