# Directory Structure Guide

This document describes the reorganized project structure for better clarity and maintainability.

## Overview

The project follows industry-standard practices with clear separation of concerns:
- **Client-side utilities** separated from **server-side utilities**
- **Constants** organized by domain
- **Types** organized by domain
- **Barrel exports** for cleaner imports

## Directory Structure

```
dreambeesart-avatar-forge/
├── app/                          # Next.js App Router
│   ├── api/                      # API routes (server-side only)
│   │   └── gemini/
│   │       ├── generate/route.ts
│   │       └── edit/route.ts
│   ├── collection/               # Collection page route
│   ├── editor/                   # Editor page route
│   ├── ideation/                 # Ideation page route
│   ├── layout.tsx                # Root layout
│   └── page.tsx                  # Home page (redirect)
│
├── components/                   # React components
│   ├── avatar/                   # Avatar-specific components
│   ├── layout/                   # Layout components (Header, Footer, etc.)
│   └── ui/                       # Reusable UI components
│
├── hooks/                        # React hooks
│   └── use-avatar-studio.ts
│
├── lib/                          # Utility libraries
│   ├── client/                   # Client-side utilities (browser-only)
│   │   ├── api.ts                # API client for client-side calls
│   │   ├── avatar.ts             # Avatar utility functions
│   │   ├── storage.ts            # IndexedDB storage service
│   │   └── index.ts              # Barrel export
│   │
│   ├── server/                   # Server-side utilities (Node.js only)
│   │   ├── api-validation.ts     # API route validation helpers
│   │   ├── gemini.ts             # Gemini API integration
│   │   └── index.ts              # Barrel export
│   │
│   ├── shared/                   # Shared utilities (client & server)
│   │   └── traits.ts             # Trait definitions and factory
│   │
│   └── constants/                # Application constants
│       ├── app.ts                # App-wide constants (routes, pagination, etc.)
│       ├── storage.ts            # Storage-related constants
│       ├── gemini.ts             # Gemini API constants
│       └── index.ts              # Barrel export
│
├── types/                        # TypeScript type definitions
│   ├── api.ts                    # API request/response types
│   ├── avatar.ts                 # Avatar and trait types
│   └── index.ts                  # Barrel export
│
└── docs/                         # Documentation
    ├── COMPONENT_ARCHITECTURE.md
    ├── SERVER_CLIENT_SEPARATION.md
    ├── REFACTORING_SUMMARY.md
    └── DIRECTORY_STRUCTURE.md
```

## Directory Descriptions

### `/lib/client/` - Client-Side Utilities

**Purpose**: Utilities that require browser APIs or client-side execution.

**Files**:
- `api.ts` - Fetch-based API client for making requests from the browser
- `avatar.ts` - Avatar utility functions (download, create, etc.)
- `storage.ts` - IndexedDB storage service for persistent data

**Usage**: Import only in client components or hooks.

**Example**:
```tsx
'use client';
import { apiClient } from '@/lib/client/api';
import { avatarStorage } from '@/lib/client/storage';
```

### `/lib/server/` - Server-Side Utilities

**Purpose**: Utilities that run only on the server (Node.js environment).

**Files**:
- `gemini.ts` - Gemini API integration (requires server environment variables)
- `api-validation.ts` - Validation helpers for API routes

**Usage**: Import only in API routes or server components.

**Example**:
```ts
import { generateAvatarImage } from '@/lib/server/gemini';
import { validateRequiredString } from '@/lib/server/api-validation';
```

### `/lib/shared/` - Shared Utilities

**Purpose**: Utilities that can be used in both client and server contexts.

**Files**:
- `traits.ts` - Trait definitions and factory pattern implementation

**Usage**: Can be imported anywhere.

**Example**:
```tsx
import { TRAITS } from '@/lib/shared/traits';
```

### `/lib/constants/` - Application Constants

**Purpose**: Centralized constants organized by domain.

**Files**:
- `app.ts` - App-wide constants (routes, pagination, delays)
- `storage.ts` - Storage-related constants (DB name, version, etc.)
- `gemini.ts` - Gemini API constants (model name, default prompts)

**Usage**: Import from barrel export or specific file.

**Example**:
```tsx
import { ROUTES, PAGINATION } from '@/lib/constants';
// or
import { STORAGE } from '@/lib/constants/storage';
```

### `/types/` - Type Definitions

**Purpose**: TypeScript type definitions organized by domain.

**Files**:
- `api.ts` - API request/response types
- `avatar.ts` - Avatar, trait, and state management types
- `index.ts` - Barrel export for all types

**Usage**: Import from barrel export or specific file.

**Example**:
```tsx
import type { Avatar } from '@/types/avatar';
import type { ApiError } from '@/types/api';
// or
import type { Avatar, ApiError } from '@/types';
```

## Import Patterns

### Barrel Exports

Barrel exports allow cleaner imports:

```tsx
// ✅ Preferred - Use barrel exports when importing multiple things
import { apiClient, avatarStorage, createAvatar } from '@/lib/client';
import { generateAvatarImage, validateRequiredString } from '@/lib/server';
import { ROUTES, PAGINATION, STORAGE } from '@/lib/constants';
import type { Avatar, ApiError } from '@/types';

// ✅ Also acceptable - Direct imports for single items
import { apiClient } from '@/lib/client/api';
import type { Avatar } from '@/types/avatar';
```

### Clear Boundaries

**Client vs Server**:
```tsx
// ❌ Wrong - Server utility in client component
'use client';
import { generateAvatarImage } from '@/lib/server/gemini'; // Error!

// ✅ Correct - Client utility in client component
'use client';
import { apiClient } from '@/lib/client/api';
```

**Shared utilities**:
```tsx
// ✅ Correct - Shared utilities work everywhere
import { TRAITS } from '@/lib/shared/traits';
```

## Migration Notes

### Old Import Paths → New Import Paths

| Old | New |
|-----|-----|
| `@/lib/storage` | `@/lib/client/storage` |
| `@/lib/api-client` | `@/lib/client/api` |
| `@/lib/avatar-utils` | `@/lib/client/avatar` |
| `@/lib/gemini` | `@/lib/server/gemini` |
| `@/lib/api-validation` | `@/lib/server/api-validation` |
| `@/lib/traits` | `@/lib/shared/traits` |
| `@/lib/constants` | `@/lib/constants/app` or `@/lib/constants` |
| `@/types` | `@/types/avatar` or `@/types` (barrel) |

## Benefits

1. **Clear Separation**: Easy to identify client vs server code
2. **Better Organization**: Related files grouped together
3. **Easier Maintenance**: Domain-specific constants and types
4. **Type Safety**: Organized types with barrel exports
5. **Scalability**: Easy to add new utilities in appropriate directories

