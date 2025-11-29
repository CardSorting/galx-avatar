/**
 * Avatar Style Service
 * Convenience service for accessing avatar style transformations
 * 
 * This service provides a simplified API that delegates to the
 * internal style factory from the modern avatar-styles module.
 * 
 * For direct access to the factory, import from:
 * @/lib/constants/avatar-styles/factories
 */

import type { AvatarStyle } from '@/lib/constants/avatar-styles';
import { styleFactory } from '@/lib/constants/avatar-styles/factories';

/**
 * Avatar style service for convenient access to style operations
 * Directly uses the internal styleFactory singleton
 */
export const avatarStyleService = {
  getAllStyles: (): AvatarStyle[] => styleFactory.getAllStyles(),
  getStyleById: (id: string): AvatarStyle | undefined => styleFactory.getStyleById(id),
  getStylesByCategory: (category: AvatarStyle['category']): AvatarStyle[] => 
    styleFactory.getStylesByCategory(category),
  getTransformationPrompt: (styleId: string): string | null => 
    styleFactory.getTransformationPrompt(styleId),
  hasStyle: (styleId: string): boolean => styleFactory.hasStyle(styleId),
  getStyleIds: (): string[] => styleFactory.getStyleIds(),
  getDefaultStyle: (): AvatarStyle | null => styleFactory.getDefaultStyle(),
};

// Export types for use in components
export type { AvatarStyle } from '@/lib/constants/avatar-styles';

