/**
 * Avatar Style Factory
 * Manages avatar style transformations with separation of concerns
 * Provides methods to retrieve, filter, and manage style options
 * 
 * This is a facade that wraps the internal style factory
 * for backward compatibility with existing code
 */

import type { AvatarStyle } from '@/lib/constants/avatar-styles';
import { styleFactory } from '@/lib/constants/avatar-styles/factories';

/**
 * Facade class for backward compatibility
 * Delegates to the internal style factory
 */
class AvatarStyleFactory {
  getAllStyles(): AvatarStyle[] {
    return styleFactory.getAllStyles();
  }

  getStyleById(id: string): AvatarStyle | undefined {
    return styleFactory.getStyleById(id);
  }

  getStylesByCategory(category: AvatarStyle['category']): AvatarStyle[] {
    return styleFactory.getStylesByCategory(category);
  }

  getTransformationPrompt(styleId: string): string | null {
    return styleFactory.getTransformationPrompt(styleId);
  }

  hasStyle(styleId: string): boolean {
    return styleFactory.hasStyle(styleId);
  }

  getStyleIds(): string[] {
    return styleFactory.getStyleIds();
  }

  getDefaultStyle(): AvatarStyle | null {
    return styleFactory.getDefaultStyle();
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

