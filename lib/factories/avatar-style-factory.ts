/**
 * Avatar Style Factory
 * Manages avatar style transformations with separation of concerns
 * Provides methods to retrieve, filter, and manage style options
 */

import type { AvatarStyle } from '@/lib/constants/avatar-styles';
import { buildStyleDefinitions } from '@/lib/constants/avatar-styles';

/**
 * Factory class for managing avatar style transformations
 */
class AvatarStyleFactory {
  private styles: AvatarStyle[];
  private stylesById: Map<string, AvatarStyle>;

  constructor() {
    this.styles = buildStyleDefinitions();
    this.stylesById = new Map(
      this.styles.map(style => [style.id, style])
    );
  }

  /**
   * Get all available styles
   */
  getAllStyles(): AvatarStyle[] {
    return [...this.styles];
  }

  /**
   * Get a style by ID
   */
  getStyleById(id: string): AvatarStyle | undefined {
    return this.stylesById.get(id);
  }

  /**
   * Get styles by category
   */
  getStylesByCategory(category: AvatarStyle['category']): AvatarStyle[] {
    return this.styles.filter(style => style.category === category);
  }

  /**
   * Get transformation prompt for a style
   */
  getTransformationPrompt(styleId: string): string | null {
    const style = this.getStyleById(styleId);
    return style?.transformationPrompt || null;
  }

  /**
   * Check if a style exists
   */
  hasStyle(styleId: string): boolean {
    return this.stylesById.has(styleId);
  }

  /**
   * Get all style IDs
   */
  getStyleIds(): string[] {
    return this.styles.map(style => style.id);
  }

  /**
   * Get default style (first available)
   */
  getDefaultStyle(): AvatarStyle | null {
    return this.styles[0] || null;
  }
}

// Singleton instance
let factoryInstance: AvatarStyleFactory | null = null;

/**
 * Get the singleton factory instance
 */
export function getAvatarStyleFactory(): AvatarStyleFactory {
  if (!factoryInstance) {
    factoryInstance = new AvatarStyleFactory();
  }
  return factoryInstance;
}

/**
 * Export convenience functions that use the factory
 */
export const avatarStyleService = {
  getAllStyles: () => getAvatarStyleFactory().getAllStyles(),
  getStyleById: (id: string) => getAvatarStyleFactory().getStyleById(id),
  getStylesByCategory: (category: AvatarStyle['category']) => 
    getAvatarStyleFactory().getStylesByCategory(category),
  getTransformationPrompt: (styleId: string) => 
    getAvatarStyleFactory().getTransformationPrompt(styleId),
  hasStyle: (styleId: string) => getAvatarStyleFactory().hasStyle(styleId),
  getStyleIds: () => getAvatarStyleFactory().getStyleIds(),
  getDefaultStyle: () => getAvatarStyleFactory().getDefaultStyle(),
};

// Export types for use in components
export type { AvatarStyle } from '@/lib/constants/avatar-styles';

