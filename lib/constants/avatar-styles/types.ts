/**
 * Type definitions for avatar style transformations
 */

import { AVATAR_STYLE_SUFFIX } from '../gemini';

/**
 * Style category types
 */
export type StyleCategory = 'artistic' | 'realistic' | 'stylized' | 'retro' | 'abstract';

/**
 * Base style definition (without transformation prompt)
 */
export interface BaseStyleDefinition {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: StyleCategory;
}

/**
 * Prompt definition interface
 * Defines a transformation prompt template with metadata
 */
export interface PromptDefinition {
  /** Unique identifier matching the style ID */
  id: string;
  /** The transformation prompt template */
  template: string;
  /** Optional metadata for prompt enhancement */
  metadata?: {
    /** Key visual elements to emphasize */
    keyElements?: string[];
    /** Color palette suggestions */
    colorPalette?: string[];
    /** Technical specifications */
    technicalSpecs?: string[];
  };
}

/**
 * Complete style transformation option for avatar creation
 */
export interface AvatarStyle extends BaseStyleDefinition {
  transformationPrompt: string;
}

/**
 * Base prompt suffix for all style transformations
 * Ensures consistent avatar formatting
 */
export const BASE_STYLE_SUFFIX = AVATAR_STYLE_SUFFIX;

