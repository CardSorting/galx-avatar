# Candy Machine & Drops Architecture Overview

**Quick Reference Guide**

---

## 🏗️ Architecture at a Glance

```
┌─────────────────────────────────────────────────────────────┐
│                      Application Layer                       │
│  (Components, Pages)                                         │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                      Hooks Layer                             │
│                                                              │
│  ┌─────────────────┐  ┌──────────────────┐                 │
│  │  useDrops()     │  │ useDropsCreation │                 │
│  │  (Business)     │  │ (Combined)       │                 │
│  └─────────────────┘  └──────────────────┘                 │
│                                                              │
│  ┌─────────────────┐  ┌──────────────────┐                 │
│  │useDropsMinting()│  │useCandyMachine   │                 │
│  │ (Combined)      │  │Blockchain()      │                 │
│  └─────────────────┘  └──────────────────┘                 │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                    Service Layer                             │
│                                                              │
│  ┌──────────────────────┐  ┌──────────────────────────┐    │
│  │  Drops Service       │  │  Candy Machine Service   │    │
│  │  (Business Logic)    │  │  (Blockchain Operations) │    │
│  │                      │  │                          │    │
│  │  - Database CRUD     │  │  - Asset Upload          │    │
│  │  - Status Calc       │  │  - CM Creation           │    │
│  │  - Validation        │  │  - Minting               │    │
│  └──────────────────────┘  └──────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                    Data Layer                                │
│                                                              │
│  ┌──────────────────┐  ┌──────────────────────────┐        │
│  │  Supabase DB     │  │  Solana Blockchain       │        │
│  │  (Drops Data)    │  │  (Candy Machines)        │        │
│  └──────────────────┘  └──────────────────────────┘        │
└─────────────────────────────────────────────────────────────┘
```

---

## 📦 Module Responsibilities

### Drops Module (`lib/drops/`)
**"What is a drop?"**
- Drop definition and business rules
- Database operations
- Status calculation
- Validation

### Candy Machine Module (`lib/candy-machine/`)
**"How to interact with blockchain?"**
- Blockchain operations
- Asset uploads
- Transaction handling
- Wallet integration

---

## 🔗 How They Work Together

### Creating a Drop

```
1. User fills form
   ↓
2. useDropsCreation() called
   ↓
3. Uses useDrops() for business logic:
   - Validate collection
   - Fetch avatars
   ↓
4. Uses useCandyMachineBlockchain() for blockchain:
   - Upload assets
   - Create Candy Machine
   - Add items
   ↓
5. Uses useDrops() to save to database:
   - Store drop record
   - Store CM address
```

### Minting from a Drop

```
1. User clicks "Mint"
   ↓
2. useDropsMinting() called
   ↓
3. Uses useDrops() for business logic:
   - Fetch drop
   - Validate status
   ↓
4. Uses useCandyMachineBlockchain() for blockchain:
   - Mint NFT
   - Get transaction
   ↓
5. Uses useDrops() to update database:
   - Increment minted count
```

---

## 📁 Quick File Reference

| Need To... | Use... | File |
|-----------|--------|------|
| Get/create drops | `useDrops()` | `hooks/use-drops.ts` |
| Create a drop | `useDropsCreation()` | `hooks/use-drops-creation.ts` |
| Mint from drop | `useDropsMinting()` | `hooks/use-drops-minting.ts` |
| Blockchain ops only | `useCandyMachineBlockchain()` | `hooks/use-candy-machine-blockchain.ts` |
| Database operations | `dropsService` | `lib/drops/drops-service.ts` |
| Blockchain utilities | `lib/candy-machine/` | `lib/candy-machine/index.ts` |

---

## 🛣️ Routes

```
/drops           → Management (useDrops + useDropsCreation)
/drops/[id]      → Minting (useDrops + useDropsMinting)
```

---

## ✅ Benefits Summary

- **Clear Separation**: Business logic ≠ Blockchain
- **No Collisions**: Isolated modules and routes
- **Maintainable**: Change one without affecting the other
- **Testable**: Test in isolation
- **Flexible**: Swap implementations easily

---

For detailed documentation, see:
- [SEPARATION_OF_CONCERNS.md](./SEPARATION_OF_CONCERNS.md)
- [RESTRUCTURING_SUMMARY.md](./RESTRUCTURING_SUMMARY.md)

