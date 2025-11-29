/**
 * Avatar style transformation definitions
 * These styles are used to transform uploaded images into avatars
 */

import { AVATAR_STYLE_SUFFIX } from './gemini';

/**
 * Style transformation option for avatar creation
 */
export interface AvatarStyle {
  id: string;
  name: string;
  description: string;
  icon: string;
  transformationPrompt: string;
  category?: 'artistic' | 'realistic' | 'stylized' | 'retro';
}

/**
 * Base prompt suffix for all style transformations
 * Ensures consistent avatar formatting
 */
const BASE_STYLE_SUFFIX = AVATAR_STYLE_SUFFIX;

/**
 * Style transformation definitions
 */
const STYLE_DEFINITIONS: Omit<AvatarStyle, 'transformationPrompt'>[] = [
  {
    id: 'cyberpunk',
    name: 'Cyberpunk',
    description: 'Neon-lit futuristic style',
    icon: '⚡',
    category: 'stylized',
  },
  {
    id: 'fantasy',
    name: 'Fantasy',
    description: 'Magical and mystical transformation',
    icon: '✨',
    category: 'stylized',
  },
  {
    id: 'anime',
    name: 'Anime',
    description: 'Japanese animation style',
    icon: '🎨',
    category: 'stylized',
  },
  {
    id: 'realistic',
    name: 'Realistic',
    description: 'Photorealistic enhancement',
    icon: '📸',
    category: 'realistic',
  },
  {
    id: 'watercolor',
    name: 'Watercolor',
    description: 'Soft artistic painting style',
    icon: '🖌️',
    category: 'artistic',
  },
  {
    id: 'pixel',
    name: 'Pixel Art',
    description: 'Retro pixelated style',
    icon: '🎮',
    category: 'retro',
  },
];

/**
 * Transformation prompt templates for each style
 */
const TRANSFORMATION_TEMPLATES: Record<string, string> = {
  cyberpunk: 'Transform this image into a cyberpunk avatar with neon lighting, digital glitch effects, and futuristic elements.',
  fantasy: 'Transform this image into a fantasy avatar with magical elements, ethereal glow, and mystical atmosphere.',
  anime: 'Transform this image into an anime-style avatar with vibrant colors, expressive features, and stylized art.',
  realistic: 'Transform this image into a realistic avatar with enhanced details, professional lighting, and natural appearance.',
  watercolor: 'Transform this image into a watercolor painting avatar with soft brush strokes, flowing colors, and artistic texture.',
  pixel: 'Transform this image into a pixel art avatar with retro gaming aesthetics, blocky pixels, and vibrant colors.',
};

/**
 * Creates a complete transformation prompt for a style
 */
function createTransformationPrompt(styleId: string): string {
  const template = TRANSFORMATION_TEMPLATES[styleId];
  if (!template) {
    throw new Error(`No transformation template found for style: ${styleId}`);
  }
  return `${template} ${BASE_STYLE_SUFFIX}`;
}

/**
 * Builds complete style definitions with transformation prompts
 */
export function buildStyleDefinitions(): AvatarStyle[] {
  return STYLE_DEFINITIONS.map(style => ({
    ...style,
    transformationPrompt: createTransformationPrompt(style.id),
  }));
}

