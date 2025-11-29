/**
 * Retro category prompt definitions
 * Centralized export for all retro style prompts
 */

import { pixelPrompt } from './pixel';
import { vintagePrompt } from './vintage';
import { eightiesPrompt } from './80s';
import { polaroidPrompt } from './polaroid';
import { sepiaPrompt } from './sepia';
import { daguerreotypePrompt } from './daguerreotype';
import { seventiesPrompt } from './70s';
import { vintage_posterPrompt } from './vintage-poster';
import { ninetiesPrompt } from './90s';
import { vhsPrompt } from './vhs';
import { newspaperPrompt } from './newspaper';
import { postcardPrompt } from './postcard';
import { pin_upPrompt } from './pin-up';
import { vintage_comicPrompt } from './vintage-comic';
import { matchboxPrompt } from './matchbox';
import { cabinet_cardPrompt } from './cabinet-card';
import { ambrotypePrompt } from './ambrotype';
import { tintypePrompt } from './tintype';
import { cyanotypePrompt } from './cyanotype';
import { albumen_printPrompt } from './albumen-print';
import type { PromptDefinition } from '../../../types';

/**
 * All retro prompt definitions
 */
export const RETRO_PROMPT_DEFINITIONS: PromptDefinition[] = [
  pixelPrompt,
  vintagePrompt,
  eightiesPrompt,
  polaroidPrompt,
  sepiaPrompt,
  daguerreotypePrompt,
  seventiesPrompt,
  vintage_posterPrompt,
  ninetiesPrompt,
  vhsPrompt,
  newspaperPrompt,
  postcardPrompt,
  pin_upPrompt,
  vintage_comicPrompt,
  matchboxPrompt,
  cabinet_cardPrompt,
  ambrotypePrompt,
  tintypePrompt,
  cyanotypePrompt,
  albumen_printPrompt,
];
