# Solana NFT Drops with Metaplex Integration Guide

This guide explains how to create Solana NFT drops using Metaplex and integrate them with your Solana wallet authentication system.

## Overview

You can mint user-generated avatars as Solana NFTs using Metaplex (the standard Solana NFT framework). This allows users to:
- Convert their AI-generated avatars into NFTs on Solana
- Create NFT collections
- Mint NFTs directly from their connected Solana wallet
- Track NFT ownership and metadata

## Prerequisites

- Solana wallet authentication already set up (✅ Completed)
- Solana wallet with SOL for transaction fees (or use devnet for testing)
- Understanding of Solana NFT standards (Metaplex Token Metadata)

## Architecture

```
User Avatar (Supabase) 
    ↓
Convert to NFT Metadata
    ↓
Upload to Arweave/IPFS (via Bundlr)
    ↓
Create NFT using Metaplex
    ↓
Mint NFT to User's Solana Wallet
    ↓
Store NFT Address in Supabase
```

## Step 1: Install Dependencies

```bash
npm install @solana/web3.js @metaplex-foundation/mpl-token-metadata @metaplex-foundation/js
```

## Step 2: Environment Variables

Add to your `.env.local`:

```env
# Solana Network Configuration
NEXT_PUBLIC_SOLANA_NETWORK=devnet # or mainnet-beta

# Optional: Custom RPC endpoint for better performance
NEXT_PUBLIC_SOLANA_RPC_URL=https://api.devnet.solana.com
```

## Step 3: Understanding Metaplex

Metaplex is the standard protocol for NFTs on Solana. It provides:
- **Token Metadata Program**: Standard for NFT metadata
- **Candy Machine**: For NFT drops and collections
- **Bundlr**: Decentralized storage (Arweave/IPFS)

## Step 4: Create NFT Collection (Optional)

You can create a collection to group related NFTs:

```typescript
import { Connection, PublicKey } from "@solana/web3.js";
import { Metaplex, bundlrStorage, keypairIdentity } from "@metaplex-foundation/js";

const connection = new Connection("https://api.devnet.solana.com", "confirmed");
const metaplex = Metaplex.make(connection)
  .use(bundlrStorage({
    address: "https://devnet.bundlr.network",
    providerUrl: "https://api.devnet.solana.com",
  }));

// Create collection NFT
const { nft: collection } = await metaplex.nfts().create({
  uri: collectionMetadataUri,
  name: "DreamBeesArt Avatars",
  sellerFeeBasisPoints: 500, // 5% royalty
  symbol: "DBA",
  isCollection: true,
});
```

## Step 5: Upload Metadata to Arweave/IPFS

Metaplex uses Bundlr for decentralized storage:

```typescript
import { Connection } from "@solana/web3.js";
import { Metaplex, bundlrStorage } from "@metaplex-foundation/js";

const connection = new Connection("https://api.devnet.solana.com", "confirmed");
const metaplex = Metaplex.make(connection)
  .use(bundlrStorage({
    address: "https://devnet.bundlr.network",
    providerUrl: "https://api.devnet.solana.com",
    timeout: 60000,
  }));

// Upload metadata
const { uri } = await metaplex.nfts().uploadMetadata({
  name: "DreamBeesArt Avatar #1",
  description: "AI-generated avatar",
  image: imageUrl,
  properties: {
    prompt: avatar.prompt,
    createdAt: new Date().toISOString(),
  },
});
```

## Step 6: Mint NFT

The `use-solana-nft.ts` hook handles minting:

```typescript
const { mintNFT } = useSolanaNFT();

const result = await mintNFT(avatarId, imageUrl, {
  name: "DreamBeesArt Avatar #1",
  description: "AI-generated avatar",
  image: imageUrl,
  properties: {
    avatarId,
    prompt: avatar.prompt,
  },
});
```

## Step 7: Integration with Avatar System

### 7.1 Database Schema

The migration `add_nft_columns.sql` adds:
- `nft_token_address` - The NFT mint address
- `nft_contract_address` - Collection address (optional)
- `nft_minted_at` - Timestamp
- `nft_metadata_uri` - Metadata URI

### 7.2 Using the Mint Button Component

```tsx
import { MintNFTButton } from '@/components/avatar/MintNFTButton';

<MintNFTButton
  avatarId={avatar.id}
  imageUrl={avatar.image_url}
  prompt={avatar.prompt}
  userId={user.id}
/>
```

## Step 8: Network Configuration

### Devnet (Testing)
- RPC: `https://api.devnet.solana.com`
- Bundlr: `https://devnet.bundlr.network`
- Get free SOL: https://faucet.solana.com

### Mainnet (Production)
- RPC: `https://api.mainnet-beta.solana.com` (or use a custom RPC)
- Bundlr: `https://node1.bundlr.network`
- Requires real SOL for fees

## Step 9: Best Practices

### 9.1 RPC Endpoints

Use a custom RPC endpoint for better performance:
- **Helius**: https://www.helius.dev/
- **QuickNode**: https://www.quicknode.com/
- **Alchemy**: https://www.alchemy.com/

### 9.2 Error Handling

```typescript
try {
  const result = await mintNFT(...);
  if (!result.success) {
    // Handle error
    console.error(result.error);
  }
} catch (err) {
  // Handle exception
  console.error('Minting failed:', err);
}
```

### 9.3 Transaction Confirmation

```typescript
// Wait for confirmation
const signature = await connection.confirmTransaction(txSignature, 'confirmed');
```

### 9.4 Gas Optimization

- Batch operations when possible
- Use compression for metadata
- Cache metadata URIs

## Step 10: Testing

### 10.1 Test on Devnet

1. Set `NEXT_PUBLIC_SOLANA_NETWORK=devnet`
2. Get free SOL from faucet
3. Test minting flow
4. Verify NFT appears in wallet

### 10.2 Test on Mainnet

1. Set `NEXT_PUBLIC_SOLANA_NETWORK=mainnet-beta`
2. Ensure wallet has SOL
3. Test with small amounts first
4. Monitor transaction costs

## Troubleshooting

### Wallet Not Connecting
- Ensure wallet extension is installed
- Check wallet is unlocked
- Verify network matches (devnet/mainnet)

### Minting Fails
- Check wallet has sufficient SOL
- Verify RPC endpoint is accessible
- Check network connectivity
- Review transaction logs

### Metadata Not Loading
- Verify Bundlr upload succeeded
- Check metadata URI format
- Ensure metadata follows Metaplex standard

### Bundlr Upload Fails
- Ensure wallet has SOL for upload fees
- Check network connectivity
- Try alternative storage (IPFS directly)

## Advanced Features

### NFT Collections

Create a collection to group related NFTs:

```typescript
// Create collection
const { nft: collection } = await metaplex.nfts().create({
  uri: collectionMetadataUri,
  name: "DreamBeesArt Avatars",
  isCollection: true,
});

// Mint NFT to collection
const { nft } = await metaplex.nfts().create({
  uri: metadataUri,
  name: "Avatar #1",
  collection: collection.address,
});
```

### Royalties

Set royalties when creating NFTs:

```typescript
const { nft } = await metaplex.nfts().create({
  uri: metadataUri,
  name: "Avatar #1",
  sellerFeeBasisPoints: 500, // 5% royalty
  creators: [{
    address: creatorPublicKey,
    share: 100,
  }],
});
```

### Verified Collections

Verify collection membership:

```typescript
await metaplex.nfts().verifyCollection({
  mintAddress: nft.address,
  collectionMintAddress: collection.address,
});
```

## Additional Resources

- [Metaplex Documentation](https://docs.metaplex.com/)
- [Solana Web3.js](https://solana-labs.github.io/solana-web3.js/)
- [Metaplex Token Metadata Standard](https://docs.metaplex.com/programs/token-metadata/)
- [Bundlr Documentation](https://docs.bundlr.network/)

## Why Metaplex?

Metaplex is the industry-standard protocol for Solana NFTs:
- ✅ Standard protocol used by the entire Solana ecosystem
- ✅ Full feature set: collections, royalties, verified creators
- ✅ Better performance with direct RPC connections
- ✅ Active development and comprehensive documentation

## Next Steps

1. Test minting on Devnet
2. Set up custom RPC endpoint (optional)
3. Create NFT collection (optional)
4. Deploy to Mainnet
5. Monitor and optimize

