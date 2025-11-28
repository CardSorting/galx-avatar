# IPFS Setup - Next Steps

## ✅ What's Done
- Bundlr storage configured in Metaplex
- Upload verification added
- Error handling with retries implemented

## 🚀 What You Need to Do

### 1. Fund Your Wallet
- **Devnet**: Get free SOL from https://faucet.solana.com
- **Mainnet**: Buy SOL and send to your wallet
- **Recommended**: 0.1-0.5 SOL for testing

### 2. Test Upload
1. Connect your Solana wallet
2. Create a test drop with a few avatars
3. Watch for upload progress
4. Verify Arweave URIs are returned

### 3. Check Results
- Uploads should return Arweave URIs (starts with `ar://` or `https://arweave.net/`)
- Files are permanently stored on Arweave
- Each upload costs a small amount of SOL (~$0.0001-0.001)

## ⚙️ Optional Configuration

Add to `.env.local` if you need custom settings:
```env
# Optional - defaults work fine
BUNDLR_PROVIDER_URL=https://devnet.bundlr.network
```

## 📝 Notes
- No API keys needed - uses wallet connection
- Network auto-detects from `NEXT_PUBLIC_SOLANA_NETWORK`
- Arweave can be slow (1-5 minutes to propagate)
- Uploads are permanent (one-time payment)

## 🎯 That's It!
You're ready to test. Just make sure your wallet has SOL and try creating a drop!

