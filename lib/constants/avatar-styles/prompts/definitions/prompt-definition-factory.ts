/**
 * Prompt Definition Factory
 * Creates PromptDefinition objects from individual definition files
 */

import type { PromptDefinition } from '../../types';
import { STYLIZED_PROMPT_DEFINITIONS } from './stylized';
import { REALISTIC_PROMPT_DEFINITIONS } from './realistic';
import { ARTISTIC_PROMPT_DEFINITIONS } from './artistic';
import { RETRO_PROMPT_DEFINITIONS } from './retro';
import { ABSTRACT_PROMPT_DEFINITIONS } from './abstract';

/**
 * Factory class for creating prompt definitions
 * Loads definitions from individual category definition files
 */
class PromptDefinitionFactory {
  private definitionsCache: Map<string, PromptDefinition> | null = null;

  constructor() {
    // Cache is built lazily on first access
  }

  /**
   * Create a prompt definition from a template string
   */
  createFromTemplate(id: string, template: string, metadata?: PromptDefinition['metadata']): PromptDefinition {
    return {
      id,
      template,
      metadata,
    };
  }

  /**
   * Get a prompt definition by ID
   */
  getDefinition(styleId: string, category?: string): PromptDefinition | null {
    if (!this.definitionsCache) {
      this.buildDefinitionsCache();
    }

    return this.definitionsCache?.get(styleId) || null;
  }

  /**
   * Get all prompt definitions
   */
  getAllDefinitions(): PromptDefinition[] {
    if (!this.definitionsCache) {
      this.buildDefinitionsCache();
    }

    return Array.from(this.definitionsCache?.values() || []);
  }

  /**
   * Build definitions cache from individual definition files
   */
  private buildDefinitionsCache(): void {
    this.definitionsCache = new Map();

    // Load all category definitions
    const allDefinitions = [
      ...STYLIZED_PROMPT_DEFINITIONS,
      ...REALISTIC_PROMPT_DEFINITIONS,
      ...ARTISTIC_PROMPT_DEFINITIONS,
      ...RETRO_PROMPT_DEFINITIONS,
      ...ABSTRACT_PROMPT_DEFINITIONS,
    ];

    for (const def of allDefinitions) {
      this.definitionsCache.set(def.id, def);
    }
  }

  /**
   * Check if a prompt definition exists
   */
  hasDefinition(styleId: string): boolean {
    return this.getDefinition(styleId) !== null;
  }

  /**
   * Get prompt template by ID
   */
  getTemplate(styleId: string, category?: string): string | null {
    const definition = this.getDefinition(styleId, category);
    return definition?.template || null;
  }
}

// Singleton instance
let promptDefinitionFactoryInstance: PromptDefinitionFactory | null = null;

/**
 * Get the singleton prompt definition factory instance
 */
export function getPromptDefinitionFactory(): PromptDefinitionFactory {
  if (!promptDefinitionFactoryInstance) {
    promptDefinitionFactoryInstance = new PromptDefinitionFactory();
  }
  return promptDefinitionFactoryInstance;
}

/**
 * Export convenience functions
 */
export const promptDefinitionFactory = {
  createFromTemplate: (id: string, template: string, metadata?: PromptDefinition['metadata']) =>
    getPromptDefinitionFactory().createFromTemplate(id, template, metadata),
  getDefinition: (styleId: string, category?: string) =>
    getPromptDefinitionFactory().getDefinition(styleId, category),
  getAllDefinitions: () => getPromptDefinitionFactory().getAllDefinitions(),
  hasDefinition: (styleId: string) => getPromptDefinitionFactory().hasDefinition(styleId),
  getTemplate: (styleId: string, category?: string) =>
    getPromptDefinitionFactory().getTemplate(styleId, category),
};

