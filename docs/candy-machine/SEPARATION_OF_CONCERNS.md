# Separation of Concerns - Drops & Candy Machine Architecture

**Date**: Current Session  
**Status**: Complete

---

## Overview

This document describes the separation of concerns between **Drops** (business logic) and **Candy Machine** (blockchain operations) to ensure clean architecture, maintainability, and clarity.

---

## Architecture Principles

### 1. Clear Module Boundaries

- **Drops Module** (`lib/drops/`): Business logic, database operations, UI state
- **Candy Machine Module** (`lib/candy-machine/`): Blockchain operations only
- **Interfaces** (`lib/candy-machine/interfaces.ts`): Clear contracts between modules

### 2. Separation of Concerns

| Concern | Module | Responsibility |
|---------|--------|----------------|
| **Business Logic** | Drops | Drop status, validation, database CRUD |
| **Blockchain Operations** | Candy Machine | CM creation, minting, asset uploads |
| **UI State** | Drops | Progress tracking, transaction status |
| **Data Layer** | Drops | Database queries, persistence |

### 3. Hook Organization

| Hook | Purpose | Used By |
|------|---------|---------|
| `useDrops()` | Drop business logic only | Drop management pages |
| `useDropsCreation()` | Creating drops (combines drops + blockchain) | Create drop modals |
| `useDropsMinting()` | Minting from drops (combines drops + blockchain) | Minting pages |
| `useCandyMachineBlockchain()` | Blockchain operations only | Internal use |
| `useCandyMachine()` | Legacy wrapper (backward compatibility) | Existing components |

---

## Directory Structure

```
lib/
├── drops/                          # Drops Module (Business Logic)
│   ├── drops-service.ts           # Database operations
│   └── index.ts                   # Module exports
│
├── candy-machine/                  # Candy Machine Module (Blockchain)
│   ├── interfaces.ts              # Contracts between modules
│   └── index.ts                   # Re-exports from nft/ directory
│
└── nft/                            # Shared NFT utilities
    ├── asset-upload-service.ts
    ├── candy-machine-creator.ts
    ├── candy-machine-blockchain-service.ts
    ├── candy-machine-service.ts    # @deprecated - use drops-service
    └── metaplex-helpers.ts

hooks/
├── use-drops.ts                   # Drops business logic
├── use-drops-creation.ts          # Creating drops (drops + blockchain)
├── use-drops-minting.ts           # Minting (drops + blockchain)
├── use-candy-machine-blockchain.ts # Blockchain operations only
└── use-candy-machine.ts           # Legacy wrapper

components/
└── drops/                         # Drop UI components (uses hooks above)

app/
└── (app)/
    └── drops/                     # Drop routes
        ├── page.tsx              # Management page
        └── [dropId]/
            └── page.tsx          # Minting page
```

---

## Module Responsibilities

### Drops Module (`lib/drops/`)

**Responsibility**: Drop business logic and data management

**Services**:
- `DropsService`: Database CRUD operations
- Drop status calculation
- Collection avatar fetching
- Validation and business rules

**Does NOT**:
- ❌ Handle blockchain operations
- ❌ Create Candy Machines
- ❌ Mint NFTs
- ❌ Upload assets to IPFS/Arweave

**Example**:
```typescript
import { dropsService } from '@/lib/drops';

// Get drop from database
const drop = await dropsService.getDrop(dropId);

// Calculate status
const status = dropsService.getDropStatus(drop);
```

---

### Candy Machine Module (`lib/candy-machine/`)

**Responsibility**: Blockchain operations only

**Services**:
- Asset upload to IPFS/Arweave
- Candy Machine creation
- Adding items to Candy Machine
- Minting from Candy Machine
- Wallet integration

**Does NOT**:
- ❌ Handle database operations
- ❌ Calculate drop status
- ❌ Validate business rules
- ❌ Manage UI state

**Example**:
```typescript
import { createCandyMachineV3 } from '@/lib/candy-machine';

// Create Candy Machine on blockchain
const result = await createCandyMachineV3(metaplex, {
  items: uploadedAssets,
  priceLamports: 1000000000,
  // ... other params
});
```

---

## Interfaces

### Clear Contracts Between Modules

**File**: `lib/candy-machine/interfaces.ts`

Defines clear contracts for communication between drops and candy-machine modules:

```typescript
// Request to create Candy Machine
export interface CreateCandyMachineRequest {
  items: UploadedAsset[];
  priceLamports: number;
  // ... other params
}

// Response from Candy Machine creation
export interface CreateCandyMachineResponse {
  candyMachineAddress: string;
  collectionAddress: string;
  signature: string;
}
```

---

## Hook Usage Guidelines

### For Drop Management (List, View, Delete)

```typescript
import { useDrops } from '@/hooks/use-drops';

function DropManagementPage() {
  const { getUserDrops, deleteDrop, getDropStatus } = useDrops();
  // ... use business logic hooks only
}
```

### For Creating Drops

```typescript
import { useDropsCreation } from '@/hooks/use-drops-creation';

function CreateDropModal() {
  const { createDrop, isCreating, creationProgress } = useDropsCreation();
  // ... combines drops + blockchain operations
}
```

### For Minting from Drops

```typescript
import { useDropsMinting } from '@/hooks/use-drops-minting';

function MintPage() {
  const { mintFromDrop, isMinting, transactionStatus } = useDropsMinting();
  // ... combines drops + blockchain operations
}
```

### For Blockchain Operations Only

```typescript
import { useCandyMachineBlockchain } from '@/hooks/use-candy-machine-blockchain';

// Advanced use case - direct blockchain operations
const { createCandyMachine, uploadAssets } = useCandyMachineBlockchain();
```

---

## Routing Structure

### Drop Routes

```
/drops                    # Management page (protected)
/drops/[dropId]          # Public minting page
```

**Route Isolation**:
- Management routes: Protected, uses `useDrops()` + `useDropsCreation()`
- Minting routes: Public, uses `useDrops()` + `useDropsMinting()`
- No route collisions
- Clear separation between protected and public routes

---

## Migration Guide

### Old Code (Before Separation)

```typescript
// ❌ Old: Mixed concerns
import { useCandyMachine } from '@/hooks/use-candy-machine';
import { candyMachineService } from '@/lib/nft/candy-machine-service';

const { createDrop, mintFromDrop } = useCandyMachine();
const drops = await candyMachineService.getUserDrops(userId);
```

### New Code (After Separation)

```typescript
// ✅ New: Separated concerns
import { useDrops } from '@/hooks/use-drops';
import { useDropsCreation } from '@/hooks/use-drops-creation';
import { useDropsMinting } from '@/hooks/use-drops-minting';

// Business logic
const drops = useDrops();
const userDrops = await drops.getUserDrops(userId);

// Creating drops
const creation = useDropsCreation();
await creation.createDrop(params);

// Minting
const minting = useDropsMinting();
await minting.mintFromDrop(dropId);
```

---

## Benefits

### 1. **Clear Separation**
- Business logic separate from blockchain operations
- Easy to understand what each module does
- Clear responsibilities

### 2. **Better Testing**
- Test business logic without blockchain
- Test blockchain operations in isolation
- Mock interfaces easily

### 3. **Improved Maintainability**
- Changes to blockchain don't affect business logic
- Changes to business logic don't affect blockchain
- Easier to debug issues

### 4. **No Collisions**
- Distinct module boundaries
- Clear routing structure
- No naming conflicts

### 5. **Flexibility**
- Can swap blockchain implementations
- Can change business logic independently
- Easy to add new features

---

## File Reference

### New Files (Separation)

- `lib/drops/drops-service.ts` - Drop database operations
- `lib/drops/index.ts` - Drops module exports
- `lib/candy-machine/interfaces.ts` - Module contracts
- `lib/candy-machine/index.ts` - Candy Machine module exports
- `hooks/use-drops.ts` - Drop business logic hook
- `hooks/use-drops-creation.ts` - Drop creation hook
- `hooks/use-drops-minting.ts` - Drop minting hook
- `hooks/use-candy-machine-blockchain.ts` - Blockchain operations hook

### Deprecated Files (Still Work, But Use New Ones)

- `lib/nft/candy-machine-service.ts` - Use `lib/drops/drops-service.ts` instead
- `hooks/use-candy-machine.ts` - Still works for backward compatibility, but prefer new hooks

---

## Best Practices

### ✅ DO

- Use `useDrops()` for business logic only
- Use `useDropsCreation()` when creating drops
- Use `useDropsMinting()` when minting
- Keep blockchain operations in `lib/candy-machine/`
- Keep business logic in `lib/drops/`
- Use interfaces for module communication

### ❌ DON'T

- Don't mix business logic with blockchain operations
- Don't import drops service in blockchain modules
- Don't import blockchain modules in drops service
- Don't bypass interfaces
- Don't use deprecated hooks in new code

---

## Example: Creating a Drop (Full Flow)

```typescript
// 1. User fills form in CreateDropModal
const params: CreateDropParams = { /* ... */ };

// 2. Call creation hook (handles everything)
const { createDrop, creationProgress } = useDropsCreation();
await createDrop(params);

// Behind the scenes:
// - useDropsCreation() uses useDrops() for business logic
// - useDropsCreation() uses useCandyMachineBlockchain() for blockchain
// - Clear separation, combined for convenience
```

---

## Conclusion

The separation of concerns ensures:

1. ✅ **Clear boundaries** between business logic and blockchain
2. ✅ **Better maintainability** with isolated modules
3. ✅ **No collisions** with distinct routes and modules
4. ✅ **Improved testing** with separated concerns
5. ✅ **Future-proof** architecture

**Status**: ✅ Complete and ready for use!

