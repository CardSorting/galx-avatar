/**
 * Prompt exports
 * Centralized export for all transformation prompt templates
 */

export { STYLIZED_PROMPTS } from './stylized';
export { REALISTIC_PROMPTS } from './realistic';
export { ARTISTIC_PROMPTS } from './artistic';
export { RETRO_PROMPTS } from './retro';
export { ABSTRACT_PROMPTS } from './abstract';

/**
 * Combined prompts map
 */
import { STYLIZED_PROMPTS } from './stylized';
import { REALISTIC_PROMPTS } from './realistic';
import { ARTISTIC_PROMPTS } from './artistic';
import { RETRO_PROMPTS } from './retro';
import { ABSTRACT_PROMPTS } from './abstract';

export const ALL_PROMPTS: Record<string, string> = {
  ...STYLIZED_PROMPTS,
  ...REALISTIC_PROMPTS,
  ...ARTISTIC_PROMPTS,
  ...RETRO_PROMPTS,
  ...ABSTRACT_PROMPTS,
};

