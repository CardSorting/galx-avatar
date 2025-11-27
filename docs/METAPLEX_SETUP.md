# Metaplex Setup Guide

Complete guide for setting up Metaplex for Solana NFT creation.

## Installation

The required packages are already installed:

```bash
npm install @solana/web3.js @metaplex-foundation/js @metaplex-foundation/mpl-token-metadata
```

## Environment Variables

Add to `.env.local`:

```env
# Solana Network
NEXT_PUBLIC_SOLANA_NETWORK=devnet # or mainnet-beta

# Optional: Custom RPC endpoint
NEXT_PUBLIC_SOLANA_RPC_URL=https://api.devnet.solana.com
```

## How It Works

### 1. Wallet Connection
- Uses your existing `useSolanaWallet` hook
- Connects to Phantom, Solflare, or Brave Wallet

### 2. NFT Creation
- Creates NFT metadata
- Uploads to decentralized storage (via Metaplex)
- Mints NFT to user's wallet
- Stores NFT address in database

### 3. Storage
- Metaplex handles storage automatically
- Uses default storage provider
- Metadata uploaded to Arweave/IPFS

## Usage

```tsx
import { MintNFTButton } from '@/components/avatar/MintNFTButton';

<MintNFTButton
  avatarId={avatar.id}
  imageUrl={avatar.image_url}
  prompt={avatar.prompt}
  userId={user.id}
/>
```

## Database Migration

Run the migration to add NFT columns:

```sql
-- Run: supabase/migrations/add_nft_columns.sql
```

This adds:
- `nft_token_address` - NFT mint address
- `nft_contract_address` - Collection address (optional)
- `nft_minted_at` - Timestamp
- `nft_metadata_uri` - Metadata URI

## Testing

1. Set `NEXT_PUBLIC_SOLANA_NETWORK=devnet`
2. Get free SOL from https://faucet.solana.com
3. Connect wallet
4. Mint an avatar as NFT
5. Verify NFT in wallet

## Production

1. Set `NEXT_PUBLIC_SOLANA_NETWORK=mainnet-beta`
2. Ensure wallet has SOL
3. Test thoroughly
4. Deploy

## Troubleshooting

### "Cannot find module '@metaplex-foundation/js'"
- Run: `npm install`

### "Storage plugin not available"
- Metaplex handles storage automatically
- No additional configuration needed

### "Wallet not found"
- Ensure wallet extension is installed
- Check wallet is unlocked

### Database errors
- Run the migration: `add_nft_columns.sql`
- Verify columns exist in database

## Resources

- [Metaplex Documentation](https://docs.metaplex.com/)
- [Solana Web3.js](https://solana-labs.github.io/solana-web3.js/)
- [Metaplex Token Metadata](https://docs.metaplex.com/programs/token-metadata/)

