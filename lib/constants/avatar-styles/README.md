# Avatar Styles Architecture

This module provides a factory-based architecture for managing avatar style transformations with clear separation of concerns.

## Structure

```
avatar-styles/
├── types.ts                    # Type definitions
├── categories/                 # Style definitions by category
│   ├── stylized.ts
│   ├── realistic.ts
│   ├── artistic.ts
│   ├── retro.ts
│   └── abstract.ts
├── prompts/                    # Prompt templates
│   ├── definitions/           # Factory-based prompt definitions
│   │   ├── stylized/         # Individual prompt files
│   │   │   ├── cyberpunk.ts
│   │   │   └── index.ts
│   │   ├── prompt-definition-factory.ts
│   │   └── index.ts
│   ├── stylized.ts           # Legacy prompt exports (backward compatible)
│   ├── realistic.ts
│   ├── artistic.ts
│   ├── retro.ts
│   ├── abstract.ts
│   └── index.ts
└── factories/                 # Factory classes
    ├── style-factory.ts      # Creates complete AvatarStyle objects
    ├── prompt-factory.ts     # Creates transformation prompts
    └── index.ts
```

## Architecture Principles

### 1. Separation of Concerns

- **Categories**: Define style metadata (id, name, description, icon, category)
- **Prompts**: Define transformation prompt templates
- **Factories**: Combine definitions to create complete style objects

### 2. Factory Pattern

The module uses factory patterns at multiple levels:

- **PromptDefinitionFactory**: Creates `PromptDefinition` objects from individual files or legacy formats
- **PromptFactory**: Creates complete transformation prompts (template + suffix)
- **StyleFactory**: Creates complete `AvatarStyle` objects (metadata + prompt)

### 3. Backward Compatibility

The architecture maintains backward compatibility:
- Legacy `Record<string, string>` prompt exports are still available
- New factory-based definitions can coexist with legacy formats
- The prompt factory automatically falls back to legacy format if needed

## Usage

### Basic Usage

```typescript
import { styleFactory } from '@/lib/constants/avatar-styles';

// Get all styles
const allStyles = styleFactory.getAllStyles();

// Get a specific style
const cyberpunkStyle = styleFactory.getStyleById('cyberpunk');

// Get styles by category
const stylizedStyles = styleFactory.getStylesByCategory('stylized');
```

### Using Prompt Factory Directly

```typescript
import { promptFactory } from '@/lib/constants/avatar-styles';

// Create a complete transformation prompt
const prompt = promptFactory.createPrompt('cyberpunk', 'stylized');

// Get just the template (without suffix)
const template = promptFactory.getTemplate('cyberpunk', 'stylized');
```

### Using Prompt Definition Factory

```typescript
import { promptDefinitionFactory } from '@/lib/constants/avatar-styles';

// Get prompt definition with metadata
const definition = promptDefinitionFactory.getDefinition('cyberpunk', 'stylized');
// Returns: { id, template, metadata? }

// Get all definitions
const allDefinitions = promptDefinitionFactory.getAllDefinitions();
```

## Adding New Styles

### Option 1: Individual Definition File (Recommended)

Create a new file in the appropriate category directory:

```typescript
// prompts/definitions/stylized/my-new-style.ts
import type { PromptDefinition } from '../../../../types';

export const myNewStylePrompt: PromptDefinition = {
  id: 'my-new-style',
  template: 'Transform this image into...',
  metadata: {
    keyElements: ['element1', 'element2'],
    colorPalette: ['color1', 'color2'],
  },
};
```

Then add it to the category index:

```typescript
// prompts/definitions/stylized/index.ts
import { myNewStylePrompt } from './my-new-style';

export const STYLIZED_PROMPT_DEFINITIONS: PromptDefinition[] = [
  // ... existing prompts
  myNewStylePrompt,
];
```

### Option 2: Legacy Format (Quick Addition)

Add to the legacy Record in the category prompt file:

```typescript
// prompts/stylized.ts
export const STYLIZED_PROMPTS: Record<string, string> = {
  // ... existing prompts
  'my-new-style': 'Transform this image into...',
};
```

## Benefits of Factory Pattern

1. **Maintainability**: Each prompt is in its own file, making it easy to update
2. **Extensibility**: Easy to add metadata and enhance prompts
3. **Testability**: Individual prompts can be tested in isolation
4. **Type Safety**: Full TypeScript support with proper types
5. **Separation**: Clear boundaries between data, templates, and factories

## Migration Path

The system supports gradual migration:
- New styles can use individual definition files
- Existing styles continue to work via legacy format
- The factory automatically handles both formats
- No breaking changes to existing code

