/**
 * Prompt Factory
 * Creates transformation prompts for styles
 */

import { BASE_STYLE_SUFFIX } from '../types';
import { ALL_PROMPTS } from '../prompts';

/**
 * Factory class for creating transformation prompts
 */
class PromptFactory {
  /**
   * Creates a complete transformation prompt for a style
   */
  createPrompt(styleId: string): string {
    const template = ALL_PROMPTS[styleId];
    if (!template) {
      throw new Error(`No transformation template found for style: ${styleId}`);
    }
    return `${template} ${BASE_STYLE_SUFFIX}`;
  }

  /**
   * Get the base template for a style (without suffix)
   */
  getTemplate(styleId: string): string | null {
    return ALL_PROMPTS[styleId] || null;
  }

  /**
   * Check if a prompt template exists for a style
   */
  hasTemplate(styleId: string): boolean {
    return styleId in ALL_PROMPTS;
  }
}

// Singleton instance
let promptFactoryInstance: PromptFactory | null = null;

/**
 * Get the singleton prompt factory instance
 */
export function getPromptFactory(): PromptFactory {
  if (!promptFactoryInstance) {
    promptFactoryInstance = new PromptFactory();
  }
  return promptFactoryInstance;
}

/**
 * Export convenience functions
 */
export const promptFactory = {
  createPrompt: (styleId: string) => getPromptFactory().createPrompt(styleId),
  getTemplate: (styleId: string) => getPromptFactory().getTemplate(styleId),
  hasTemplate: (styleId: string) => getPromptFactory().hasTemplate(styleId),
};

