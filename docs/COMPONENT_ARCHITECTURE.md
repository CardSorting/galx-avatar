# Component Architecture Guide

This document outlines the server/client component separation strategy following Next.js 15 best practices.

## Principles

### Server Components (Default)
- **No 'use client' directive** - Components are server components by default
- **No hooks** - Cannot use React hooks (useState, useEffect, etc.)
- **No browser APIs** - Cannot access window, document, localStorage, etc.
- **Data fetching** - Can directly fetch data, access databases, file systems
- **Better performance** - Render on server, smaller bundle size
- **Can import other server components and client components**

### Client Components
- **'use client' directive required** - Must explicitly mark with 'use client'
- **Hooks allowed** - Can use all React hooks
- **Browser APIs** - Can access window, document, localStorage, IndexedDB, etc.
- **Interactivity** - Event handlers, state management, user interactions
- **Can only import other client components** - Cannot directly import server components

## Component Classification

### Server Components ✅

1. **Layout Components**
   - `components/layout/Header.tsx` - Static navigation (uses Link which works in server components)
   - `components/layout/Footer.tsx` - Static footer
   - `components/layout/ServerPageWrapper.tsx` - Page layout wrapper

2. **Loading Components**
   - `components/ui/ServerLoadingSpinner.tsx` - Pure UI spinner
   - `app/*/loading.tsx` - All loading states (server components by default in Next.js)

3. **Error Boundaries**
   - `app/*/error.tsx` - Error boundaries (can be client components if they use hooks)

### Client Components 🔷

1. **Interactive UI Components**
   - `components/ui/Button.tsx` - Has loading states, onClick handlers
   - `components/ui/Modal.tsx` - Uses portals, event listeners, refs
   - `components/ui/Pagination.tsx` - Has onClick handlers
   - `components/ui/Stepper.tsx` - Uses usePathname() hook

2. **Data-Dependent Components**
   - `app/*/page.tsx` - All page components (use hooks, IndexedDB, state)
   - `hooks/use-avatar-studio.ts` - Custom hook (must be client)

3. **Avatar Components**
   - `components/avatar/*` - All avatar components use state/handlers

4. **Storage & API**
   - `lib/storage.ts` - IndexedDB access (browser-only API)
   - `lib/api-client.ts` - fetch calls (but could be used in server components too)

## Best Practices

### 1. Maximize Server Components
- Start with server components, only convert to client when necessary
- Static content should always be server components
- Headers, footers, layouts are great candidates

### 2. Component Composition
```tsx
// ✅ Good: Server component renders client component
// Server Component
export default function Page() {
  return <ClientInteractiveComponent />;
}

// ❌ Bad: Client component directly imports server component
'use client';
import { ServerComponent } from './server'; // Error!

// ✅ Good: Server component passed as children
// Server Component
export default function Page() {
  return (
    <ClientWrapper>
      <ServerComponent /> {/* Passed as children */}
    </ClientWrapper>
  );
}
```

### 3. Loading States
- Use `loading.tsx` files (server components by default)
- Use `ServerPageLoading` for server-side loading states
- Use `PageLoading` (client) for client-side loading states

### 4. Error Handling
- `error.tsx` files can be client components if they use hooks
- Use ErrorToast for client-side error display
- Server components can throw errors naturally

### 5. Data Fetching
- Server components: Direct async/await, fetch, database access
- Client components: useEffect, SWR, React Query, or custom hooks

## Migration Checklist

When refactoring components:

- [ ] Remove 'use client' if no hooks or browser APIs used
- [ ] Check for useState, useEffect, useContext usage
- [ ] Check for window, document, localStorage, IndexedDB access
- [ ] Check for event handlers (onClick, onChange, etc.)
- [ ] Verify component can receive server components as children
- [ ] Test both server and client rendering paths

## Examples

### Converting Header to Server Component

**Before:**
```tsx
'use client';

export const Header = () => {
  return <header>...</header>;
};
```

**After:**
```tsx
// No 'use client' needed
export const Header = () => {
  return <header>...</header>;
};
```

### Loading States

**Server Component (loading.tsx):**
```tsx
import { ServerPageLoading } from '@/components/ui/ServerLoadingSpinner';

export default function PageLoading() {
  return <ServerPageLoading message="Loading..." />;
}
```

**Client Component:**
```tsx
'use client';
import { PageLoading } from '@/components/ui/LoadingSpinner';

export default function ClientComponent() {
  if (loading) return <PageLoading />;
  // ...
}
```

## Benefits

1. **Smaller Bundle Size** - Server components don't ship to client
2. **Better SEO** - Content rendered on server
3. **Faster Initial Load** - Less JavaScript to download
4. **Better Performance** - Server rendering is faster
5. **Simpler Code** - Fewer hooks, less state management

