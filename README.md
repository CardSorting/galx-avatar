# DreamBeesArt Avatar Forge

A powerful AI-driven avatar creator and editor using Google Gemini 2.5 Flash Image. Generate unique characters, apply traits, and build your collection.

## Tech Stack

- **Framework:** Next.js 15 (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **Fonts:** Inter & Orbitron (via next/font)
- **AI:** Google Gemini 2.5 Flash Image API
- **Storage:** IndexedDB (client-side persistence)

## Project Structure

```
dreambeesart-avatar-forge/
├── app/
│   ├── layout.tsx           # Root layout with fonts, metadata
│   ├── page.tsx             # Redirects to /ideation
│   ├── globals.css          # Tailwind + custom styles
│   ├── ideation/
│   │   └── page.tsx         # Step 1: Avatar generation
│   ├── collection/
│   │   └── page.tsx         # Step 2: Gallery view
│   ├── editor/
│   │   └── page.tsx         # Step 3: Trait editor
│   └── api/
│       └── gemini/
│           ├── generate/route.ts   # POST: Generate avatar
│           └── edit/route.ts       # POST: Edit avatar
├── components/
│   ├── ui/                  # Shared UI components
│   │   ├── Button.tsx
│   │   ├── Modal.tsx
│   │   ├── Pagination.tsx
│   │   └── Stepper.tsx
│   ├── avatar/              # Avatar-specific components
│   │   ├── AvatarCard.tsx
│   │   ├── AvatarDetailsModal.tsx
│   │   ├── GalleryGrid.tsx
│   │   ├── InspectorPanel.tsx
│   │   └── TraitSelector.tsx
│   └── layout/
│       ├── Header.tsx
│       ├── Footer.tsx
│       └── ErrorToast.tsx
├── lib/
│   ├── client/              # Client-side utilities
│   │   ├── api.ts           # API client for client-side calls
│   │   ├── avatar.ts        # Avatar utility functions
│   │   └── storage.ts       # IndexedDB service
│   ├── server/              # Server-side utilities
│   │   ├── gemini.ts        # Gemini API integration
│   │   └── api-validation.ts # API validation helpers
│   ├── shared/              # Shared utilities
│   │   └── traits.ts        # Trait definitions
│   └── constants/           # Application constants
│       ├── app.ts           # App-wide constants
│       ├── storage.ts       # Storage constants
│       └── gemini.ts        # Gemini constants
├── hooks/
│   └── use-avatar-studio.ts # Client-side state management hook
├── types/                   # TypeScript definitions
│   ├── api.ts               # API request/response types
│   ├── avatar.ts            # Avatar and trait types
│   └── index.ts             # Barrel export
├── next.config.ts
├── tailwind.config.ts
├── postcss.config.js
├── tsconfig.json
└── package.json
```

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Google Gemini API key

### Installation

1. Clone the repository:
   ```bash
   cd dreambeesart-avatar-forge
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   ```bash
   # Create .env.local file
   echo "GEMINI_API_KEY=your_api_key_here" > .env.local
   ```

4. Run the development server:
   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Features

### Ideation (Step 1)
- Text-to-image avatar generation
- Custom prompt input with character counter
- Automatic navigation to collection after generation

### Collection (Step 2)
- Gallery grid view with pagination
- Single and multi-select modes
- Batch download and delete operations
- Inspector panel with avatar details
- Full-size image modal view

### Editor (Step 3)
- Apply pre-built traits (lighting, backgrounds, effects, etc.)
- Custom text instructions for editing
- "Surprise Me" random trait combination
- Image history with lineage tracking
- Download edited avatars

## API Routes

### POST /api/gemini/generate
Generate a new avatar from a text prompt.

**Request:**
```json
{
  "prompt": "A cyberpunk samurai with neon armor"
}
```

**Response:**
```json
{
  "imageData": "data:image/png;base64,..."
}
```

### POST /api/gemini/edit
Edit an existing avatar with instructions.

**Request:**
```json
{
  "imageData": "data:image/png;base64,...",
  "instruction": "Add a holographic visor"
}
```

**Response:**
```json
{
  "imageData": "data:image/png;base64,..."
}
```

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `GEMINI_API_KEY` | Google Gemini API key | Yes |

## Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## Architecture Highlights

- **Server Components:** Maximized server components for optimal performance (Header, Footer, Loading states)
- **Client Components:** Strategic use of client components only where needed (interactivity, hooks, browser APIs)
- **Component Separation:** Clear server/client component architecture following Next.js 15 best practices
- **API Routes:** Secure server-side Gemini API integration
- **URL-based Routing:** Deep-linkable application states
- **IndexedDB:** Persistent avatar storage without backend dependency
- **Next.js 15 Best Practices:** Loading states, error boundaries, and Suspense patterns
- **DRY Principles:** Shared utilities, components, and constants
- **Type Safety:** Full TypeScript coverage with strict mode

## Component Architecture

The codebase follows Next.js 15 best practices for server/client component separation:

- **Server Components (Default)**: Static content, layouts, loading states
- **Client Components**: Interactive UI, state management, browser APIs
- **Proper Composition**: Server components can render client components

See [Component Architecture Guide](./docs/COMPONENT_ARCHITECTURE.md) and [Directory Structure Guide](./docs/DIRECTORY_STRUCTURE.md) for detailed documentation.

## Code Quality & Best Practices

### Shared Components & Utilities

The codebase follows DRY (Don't Repeat Yourself) principles with shared components:

- **Loading States:** `LoadingSpinner`, `PageLoading`, `InlineSpinner` for consistent loading UI
- **API Client:** Centralized `apiClient` with standardized error handling
- **Avatar Utilities:** Common operations like `downloadAvatar`, `createAvatar` consolidated
- **API Validation:** Shared validation helpers for route handlers
- **Constants:** Centralized constants in `lib/constants.ts`

### Next.js 15 Features

- **Loading States:** Each route has dedicated `loading.tsx` files for automatic loading UI
- **Error Boundaries:** Route-level `error.tsx` files for graceful error handling
- **Suspense:** Optimized Suspense boundaries with shared fallback components
- **Type Safety:** Strict TypeScript configuration with comprehensive type definitions

### Code Organization

```
lib/
├── api-client.ts          # Centralized API client
├── api-validation.ts      # Shared validation utilities
├── avatar-utils.ts        # Avatar helper functions
├── constants.ts           # Application constants
├── gemini.ts             # Gemini API integration
├── storage.ts            # IndexedDB service
└── traits.ts             # Trait definitions

components/
├── ui/
│   ├── Button.tsx                    # Client: Interactive button
│   ├── InlineSpinner.tsx             # Client: Inline loading spinner
│   ├── LoadingSpinner.tsx            # Client: Loading components
│   ├── ServerLoadingSpinner.tsx      # Server: Server-side loading
│   ├── PageSuspense.tsx              # Client: Suspense wrapper
│   ├── Stepper.tsx                   # Client: Navigation stepper
│   └── ...
└── layout/
    ├── Header.tsx                    # Server: Static navigation
    ├── Footer.tsx                    # Server: Static footer
    ├── ServerPageWrapper.tsx         # Server: Page layout wrapper
    └── ...
```

## License

MIT License - DreamBeesArt Project
