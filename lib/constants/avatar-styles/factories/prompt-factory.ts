/**
 * Prompt Factory
 * Creates transformation prompts for styles using the prompt definition factory
 * 
 * This factory provides a high-level API for creating complete transformation prompts
 * by combining prompt definitions with the base style suffix.
 */

import { BASE_STYLE_SUFFIX } from '../types';
import { promptDefinitionFactory } from '../prompts/definitions/prompt-definition-factory';

/**
 * Factory class for creating transformation prompts
 * Uses the prompt definition factory for better separation of concerns
 */
class PromptFactory {
  /**
   * Creates a complete transformation prompt for a style
   * Combines the prompt template with the base style suffix
   */
  createPrompt(styleId: string, category?: string): string {
    const definition = promptDefinitionFactory.getDefinition(styleId, category);
    if (!definition) {
      throw new Error(`No transformation template found for style: ${styleId}`);
    }
    return `${definition.template} ${BASE_STYLE_SUFFIX}`;
  }

  /**
   * Get the base template for a style (without suffix)
   */
  getTemplate(styleId: string, category?: string): string | null {
    const definition = promptDefinitionFactory.getDefinition(styleId, category);
    return definition?.template || null;
  }

  /**
   * Check if a prompt template exists for a style
   */
  hasTemplate(styleId: string, category?: string): boolean {
    return promptDefinitionFactory.hasDefinition(styleId);
  }

  /**
   * Get prompt definition with metadata
   */
  getDefinition(styleId: string, category?: string) {
    return promptDefinitionFactory.getDefinition(styleId, category);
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
  createPrompt: (styleId: string, category?: string) => 
    getPromptFactory().createPrompt(styleId, category),
  getTemplate: (styleId: string, category?: string) => 
    getPromptFactory().getTemplate(styleId, category),
  hasTemplate: (styleId: string, category?: string) => 
    getPromptFactory().hasTemplate(styleId, category),
  getDefinition: (styleId: string, category?: string) =>
    getPromptFactory().getDefinition(styleId, category),
};

