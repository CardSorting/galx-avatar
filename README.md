# NanoBanana Avatar Forge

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
nanobanana-avatar-forge/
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
│   ├── gemini.ts            # Server-side Gemini client
│   ├── storage.ts           # IndexedDB service (client-only)
│   └── traits.ts            # Trait factories and constants
├── hooks/
│   └── use-avatar-studio.ts # Client-side state management hook
├── types/
│   └── index.ts             # TypeScript definitions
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
   cd nanobanana-avatar-forge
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

- **Server Components:** Layout, Header, Footer for optimal performance
- **Client Components:** Interactive elements with `'use client'` directive
- **API Routes:** Secure server-side Gemini API integration
- **URL-based Routing:** Deep-linkable application states
- **IndexedDB:** Persistent avatar storage without backend dependency

## License

MIT License - NanoBanana Project
