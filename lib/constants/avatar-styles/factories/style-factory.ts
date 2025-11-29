/**
 * Style Factory
 * Creates complete AvatarStyle objects from base definitions and prompts
 */

import type { AvatarStyle, BaseStyleDefinition } from '../types';
import { promptFactory } from './prompt-factory';
import {
  STYLIZED_STYLES,
  REALISTIC_STYLES,
  ARTISTIC_STYLES,
  RETRO_STYLES,
  ABSTRACT_STYLES,
} from '../categories';

/**
 * Factory class for creating complete style definitions
 */
class StyleFactory {
  private allStyles: AvatarStyle[] | null = null;
  private stylesById: Map<string, AvatarStyle> | null = null;

  /**
   * Build all styles from category definitions
   */
  private buildAllStyles(): AvatarStyle[] {
    if (this.allStyles) {
      return this.allStyles;
    }

    const allBaseStyles: BaseStyleDefinition[] = [
      ...STYLIZED_STYLES,
      ...REALISTIC_STYLES,
      ...ARTISTIC_STYLES,
      ...RETRO_STYLES,
      ...ABSTRACT_STYLES,
    ];

    this.allStyles = allBaseStyles.map(style => ({
      ...style,
      transformationPrompt: promptFactory.createPrompt(style.id, style.category),
    }));

    return this.allStyles;
  }

  /**
   * Get all available styles
   */
  getAllStyles(): AvatarStyle[] {
    return [...this.buildAllStyles()];
  }

  /**
   * Get a style by ID
   */
  getStyleById(id: string): AvatarStyle | undefined {
    if (!this.stylesById) {
      this.stylesById = new Map(
        this.buildAllStyles().map(style => [style.id, style])
      );
    }
    return this.stylesById.get(id);
  }

  /**
   * Get styles by category
   */
  getStylesByCategory(category: AvatarStyle['category']): AvatarStyle[] {
    return this.buildAllStyles().filter(style => style.category === category);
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
    if (!this.stylesById) {
      this.stylesById = new Map(
        this.buildAllStyles().map(style => [style.id, style])
      );
    }
    return this.stylesById.has(styleId);
  }

  /**
   * Get all style IDs
   */
  getStyleIds(): string[] {
    return this.buildAllStyles().map(style => style.id);
  }

  /**
   * Get default style (first available)
   */
  getDefaultStyle(): AvatarStyle | null {
    const styles = this.buildAllStyles();
    return styles[0] || null;
  }
}

// Singleton instance
let styleFactoryInstance: StyleFactory | null = null;

/**
 * Get the singleton style factory instance
 */
export function getStyleFactory(): StyleFactory {
  if (!styleFactoryInstance) {
    styleFactoryInstance = new StyleFactory();
  }
  return styleFactoryInstance;
}

/**
 * Export convenience functions
 */
export const styleFactory = {
  getAllStyles: () => getStyleFactory().getAllStyles(),
  getStyleById: (id: string) => getStyleFactory().getStyleById(id),
  getStylesByCategory: (category: AvatarStyle['category']) =>
    getStyleFactory().getStylesByCategory(category),
  getTransformationPrompt: (styleId: string) =>
    getStyleFactory().getTransformationPrompt(styleId),
  hasStyle: (styleId: string) => getStyleFactory().hasStyle(styleId),
  getStyleIds: () => getStyleFactory().getStyleIds(),
  getDefaultStyle: () => getStyleFactory().getDefaultStyle(),
};

