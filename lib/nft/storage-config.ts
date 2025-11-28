/**
 * Storage configuration for Bundlr (Arweave via Irys)
 * 
 * This module provides centralized configuration for Bundlr storage.
 * Bundlr is Metaplex's recommended storage solution for permanent,
 * decentralized storage on Arweave.
 */

export interface BundlrConfig {
  network: 'devnet' | 'mainnet-beta';
  providerUrl: string;
  address: string;
}

/**
 * Get Bundlr configuration from environment variables
 * 
 * Bundlr works with wallet connection - no API keys needed.
 * Configuration is optional as Bundlr has sensible defaults.
 * 
 * @returns Bundlr configuration object
 */
export function getBundlrConfig(): BundlrConfig {
  const network = (process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet') as 'devnet' | 'mainnet-beta';
  
  // Configure Bundlr endpoint based on network
  const address = network === 'mainnet-beta'
    ? process.env.BUNDLR_PROVIDER_URL || 'https://node1.bundlr.network'
    : 'https://devnet.bundlr.network';

  // Get RPC provider URL (used by Bundlr for Solana transactions)
  const providerUrl = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 
    (network === 'mainnet-beta' 
      ? 'https://api.mainnet-beta.solana.com'
      : 'https://api.devnet.solana.com');

  return {
    network,
    providerUrl,
    address,
  };
}

/**
 * Get Bundlr address (endpoint URL) for the current network
 * 
 * @returns Bundlr endpoint URL
 */
export function getBundlrAddress(): string {
  return getBundlrConfig().address;
}

/**
 * Check if we're on mainnet
 * 
 * @returns true if network is mainnet-beta
 */
export function isMainnet(): boolean {
  return getBundlrConfig().network === 'mainnet-beta';
}

