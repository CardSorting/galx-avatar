/**
 * Realistic category prompt definitions
 * Centralized export for all realistic style prompts
 */

import { realisticPrompt } from './realistic';
import { cinematicPrompt } from './cinematic';
import { portraitPrompt } from './portrait';
import { film_noirPrompt } from './film-noir';
import { documentaryPrompt } from './documentary';
import { fashionPrompt } from './fashion';
import { street_photoPrompt } from './street-photo';
import { studio_portraitPrompt } from './studio-portrait';
import { nature_photoPrompt } from './nature-photo';
import { golden_hourPrompt } from './golden-hour';
import { black_whitePrompt } from './black-white';
import { high_contrastPrompt } from './high-contrast';
import { macroPrompt } from './macro';
import { silhouettePrompt } from './silhouette';
import { long_exposurePrompt } from './long-exposure';
import { infraredPrompt } from './infrared';
import { chiaroscuroPrompt } from './chiaroscuro';
import { rembrandt_lightingPrompt } from './rembrandt-lighting';
import { butterfly_lightingPrompt } from './butterfly-lighting';
import { bokehPrompt } from './bokeh';
import { tilt_shiftPrompt } from './tilt-shift';
import { hdrPrompt } from './hdr';
import { split_toningPrompt } from './split-toning';
import { golden_ratioPrompt } from './golden-ratio';
import { rule_of_thirdsPrompt } from './rule-of-thirds';
import type { PromptDefinition } from '../../../types';

/**
 * All realistic prompt definitions
 */
export const REALISTIC_PROMPT_DEFINITIONS: PromptDefinition[] = [
  realisticPrompt,
  cinematicPrompt,
  portraitPrompt,
  film_noirPrompt,
  documentaryPrompt,
  fashionPrompt,
  street_photoPrompt,
  studio_portraitPrompt,
  nature_photoPrompt,
  golden_hourPrompt,
  black_whitePrompt,
  high_contrastPrompt,
  macroPrompt,
  silhouettePrompt,
  long_exposurePrompt,
  infraredPrompt,
  chiaroscuroPrompt,
  rembrandt_lightingPrompt,
  butterfly_lightingPrompt,
  bokehPrompt,
  tilt_shiftPrompt,
  hdrPrompt,
  split_toningPrompt,
  golden_ratioPrompt,
  rule_of_thirdsPrompt,
];
