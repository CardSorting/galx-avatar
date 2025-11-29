/**
 * Mad-Lib Template Generator
 * 
 * Converts prompts into structured templates with both human-readable
 * and machine-readable (JSON) output formats
 */

import { extractSlots, createTemplate, fillTemplate, type SlotType, parseTemplate } from './madlib-slot-extractor';
import { getRandomTrait, TRAIT_POOLS, type TraitCategory } from './madlib-trait-pools';

export interface TemplateSection {
  name: string;
  content: string;
  slots: Array<{ type: SlotType; position: number }>;
}

export interface StructuredTemplate {
  sections: {
    background?: TemplateSection;
    costume?: TemplateSection;
    accessories?: {
      primary?: TemplateSection;
      secondary?: TemplateSection;
      micro?: TemplateSection;
      materials?: TemplateSection;
    };
    vfx?: TemplateSection;
    sfx?: TemplateSection;
    additional?: TemplateSection;
  };
}

export interface TemplateOutput {
  humanReadable: string;
  json: Record<string, any>;
  slots: Array<{ type: SlotType; originalText: string }>;
}

/**
 * Generate template from raw input text
 */
export function generateTemplate(input: string): TemplateOutput {
  const slots = extractSlots(input);
  const template = createTemplate(input, slots);
  
  // Create human-readable format
  const humanReadable = formatHumanReadable(template);
  
  // Create JSON format
  const json = formatJSON(template, slots);
  
  return {
    humanReadable,
    json,
    slots: slots.map(s => ({ type: s.type, originalText: s.originalText })),
  };
}

/**
 * Generate template from structured sections
 */
export function generateStructuredTemplate(sections: {
  background?: string;
  costume?: string;
  accessories?: {
    primary?: string;
    secondary?: string;
    micro?: string;
    materials?: string;
  };
  vfx?: string;
  sfx?: string;
  additional?: string;
}): TemplateOutput {
  const sectionTemplates: string[] = [];
  const allSlots: Array<{ type: SlotType; originalText: string; section: string }> = [];
  
  // Process each section
  if (sections.background) {
    const slots = extractSlots(sections.background);
    const template = createTemplate(sections.background, slots);
    sectionTemplates.push(`BACKGROUND:\n${template}`);
    allSlots.push(...slots.map(s => ({ ...s, section: 'background' })));
  }
  
  if (sections.costume) {
    const slots = extractSlots(sections.costume);
    const template = createTemplate(sections.costume, slots);
    sectionTemplates.push(`COSTUME / OUTFIT:\n${template}`);
    allSlots.push(...slots.map(s => ({ ...s, section: 'costume' })));
  }
  
  if (sections.accessories) {
    const accSections: string[] = [];
    
    if (sections.accessories.primary) {
      const slots = extractSlots(sections.accessories.primary);
      const template = createTemplate(sections.accessories.primary, slots);
      accSections.push(`Primary: ${template}`);
      allSlots.push(...slots.map(s => ({ ...s, section: 'accessories.primary' })));
    }
    
    if (sections.accessories.secondary) {
      const slots = extractSlots(sections.accessories.secondary);
      const template = createTemplate(sections.accessories.secondary, slots);
      accSections.push(`Secondary: ${template}`);
      allSlots.push(...slots.map(s => ({ ...s, section: 'accessories.secondary' })));
    }
    
    if (sections.accessories.micro) {
      const slots = extractSlots(sections.accessories.micro);
      const template = createTemplate(sections.accessories.micro, slots);
      accSections.push(`Micro: ${template}`);
      allSlots.push(...slots.map(s => ({ ...s, section: 'accessories.micro' })));
    }
    
    if (sections.accessories.materials) {
      const slots = extractSlots(sections.accessories.materials);
      const template = createTemplate(sections.accessories.materials, slots);
      accSections.push(`Materials: ${template}`);
      allSlots.push(...slots.map(s => ({ ...s, section: 'accessories.materials' })));
    }
    
    if (accSections.length > 0) {
      sectionTemplates.push(`ACCESSORIES:\n${accSections.join('\n')}`);
    }
  }
  
  if (sections.vfx) {
    const slots = extractSlots(sections.vfx);
    const template = createTemplate(sections.vfx, slots);
    sectionTemplates.push(`VFX / EFFECTS:\n${template}`);
    allSlots.push(...slots.map(s => ({ ...s, section: 'vfx' })));
  }
  
  if (sections.sfx) {
    const slots = extractSlots(sections.sfx);
    const template = createTemplate(sections.sfx, slots);
    sectionTemplates.push(`SFX / SOUND:\n${template}`);
    allSlots.push(...slots.map(s => ({ ...s, section: 'sfx' })));
  }
  
  if (sections.additional) {
    const slots = extractSlots(sections.additional);
    const template = createTemplate(sections.additional, slots);
    sectionTemplates.push(`ADDITIONAL ELEMENTS:\n${template}`);
    allSlots.push(...slots.map(s => ({ ...s, section: 'additional' })));
  }
  
  const fullTemplate = sectionTemplates.join('\n\n');
  
  // Create JSON structure
  const json: Record<string, any> = {};
  
  allSlots.forEach(({ type, originalText, section }) => {
    const sectionPath = section.split('.');
    let current = json;
    
    sectionPath.forEach((key, index) => {
      if (index === sectionPath.length - 1) {
        if (!current[key]) current[key] = {};
        const slotKey = type.toLowerCase().replace(/_/g, '_');
        if (!current[key][slotKey]) {
          current[key][slotKey] = '';
        }
      } else {
        if (!current[key]) current[key] = {};
        current = current[key];
      }
    });
  });
  
  return {
    humanReadable: fullTemplate,
    json,
    slots: allSlots.map(s => ({ type: s.type, originalText: s.originalText })),
  };
}

/**
 * Format template as human-readable
 */
function formatHumanReadable(template: string): string {
  // Clean up multiple spaces and format nicely
  return template
    .replace(/\s+/g, ' ')
    .replace(/\{/g, '{')
    .replace(/\}/g, '}')
    .trim();
}

/**
 * Format template as JSON structure
 */
function formatJSON(template: string, slots: Array<{ type: SlotType; originalText: string }>): Record<string, any> {
  const json: Record<string, any> = {};
  
  // Group slots by type prefix (e.g., COLOR_1, COLOR_2 -> color)
  const groupedSlots: Record<string, Array<{ type: SlotType; originalText: string }>> = {};
  
  slots.forEach(slot => {
    const prefix = slot.type.split('_')[0].toLowerCase();
    if (!groupedSlots[prefix]) {
      groupedSlots[prefix] = [];
    }
    groupedSlots[prefix].push(slot);
  });
  
  // Create JSON structure
  Object.entries(groupedSlots).forEach(([prefix, slotList]) => {
    if (slotList.length === 1) {
      const slot = slotList[0];
      const key = slot.type.toLowerCase().replace(/_/g, '_');
      json[key] = '';
    } else {
      // Multiple slots of same type - create array or numbered keys
      slotList.forEach((slot, index) => {
        const key = `${prefix}_${index + 1}`;
        json[key] = '';
      });
    }
  });
  
  return json;
}

/**
 * Randomly fill a template using trait pools
 */
export function randomFillTemplate(template: string): string {
  const slots = parseTemplate(template);
  const values: Record<SlotType, string> = {} as Record<SlotType, string>;
  
  slots.forEach(({ type }) => {
    // Determine category from slot type
    let category: TraitCategory | null = null;
    
    if (type.startsWith('COLOR')) {
      category = type.includes('GRADIENT') ? 'gradient' : 'color';
    } else if (type.includes('FABRIC')) {
      category = 'fabric';
    } else if (type.includes('METAL')) {
      category = 'metal';
    } else if (type.includes('MATERIAL')) {
      category = 'material';
    } else if (type.includes('VFX_PARTICLE') || type.includes('PARTICLE')) {
      category = 'vfx_particle';
    } else if (type.includes('VFX_GLOW')) {
      category = 'vfx_glow';
    } else if (type.includes('ACCESSORY_PRIMARY')) {
      category = 'accessory_primary';
    } else if (type.includes('ACCESSORY_SECONDARY')) {
      category = 'accessory_secondary';
    } else if (type.includes('GOTHIC')) {
      category = 'gothic';
    } else if (type.includes('FANTASY')) {
      category = 'fantasy';
    } else if (type.includes('CYBER')) {
      category = 'cyber';
    } else if (type.includes('CELESTIAL')) {
      category = 'celestial';
    } else if (type.includes('NATURE')) {
      category = 'nature';
    }
    
    if (category) {
      values[type] = getRandomTrait(category);
    } else {
      values[type] = '';
    }
  });
  
  return fillTemplate(template, values);
}

/**
 * Fill template with specific values
 */
export function fillTemplateWithValues(template: string, values: Partial<Record<SlotType, string>>): string {
  return fillTemplate(template, values as Record<SlotType, string>);
}

/**
 * Export template as JSON string
 */
export function exportTemplateJSON(template: TemplateOutput): string {
  return JSON.stringify(template.json, null, 2);
}

/**
 * Import template from JSON
 */
export function importTemplateJSON(jsonString: string): Record<string, any> {
  try {
    return JSON.parse(jsonString);
  } catch {
    return {};
  }
}

