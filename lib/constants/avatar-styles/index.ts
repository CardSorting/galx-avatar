/**
 * Avatar Styles Module
 * Main entry point for avatar style transformations
 * 
 * This module provides a factory-based architecture for managing
 * avatar style transformations with clear separation of concerns:
 * - Types: Type definitions
 * - Categories: Style definitions organized by category
 * - Prompts: Transformation prompt templates
 * - Factories: Factory classes for creating and managing styles
 */

// Export types
export type { AvatarStyle, BaseStyleDefinition, StyleCategory } from './types';
export { BASE_STYLE_SUFFIX } from './types';

// Export category definitions
export {
  STYLIZED_STYLES,
  REALISTIC_STYLES,
  ARTISTIC_STYLES,
  RETRO_STYLES,
  ABSTRACT_STYLES,
} from './categories';

// Export prompt templates
export {
  STYLIZED_PROMPTS,
  REALISTIC_PROMPTS,
  ARTISTIC_PROMPTS,
  RETRO_PROMPTS,
  ABSTRACT_PROMPTS,
  ALL_PROMPTS,
} from './prompts';

// Export factories
export { promptFactory, getPromptFactory } from './factories/prompt-factory';
export { styleFactory, getStyleFactory } from './factories/style-factory';

// Import styleFactory for use in buildStyleDefinitions
import { styleFactory } from './factories/style-factory';

/**
 * Build complete style definitions with transformation prompts
 * This is the main function used by the existing factory
 */
export function buildStyleDefinitions(): import('./types').AvatarStyle[] {
  return styleFactory.getAllStyles();
}

