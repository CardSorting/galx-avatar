/**
 * Metaplex Helper Utilities
 * Shared utilities for initializing Metaplex with wallet identity
 */

import { Connection } from '@solana/web3.js';
import { Metaplex, irysStorage } from '@metaplex-foundation/js';

/**
 * Get Solana wallet from window
 */
export function getSolanaWallet(): any {
  return (window as any).solana || 
         (window as any).phantom?.solana || 
         (window as any).braveSolana;
}

const DEFAULT_RPC = {
  devnet: 'https://api.devnet.solana.com',
  'mainnet-beta': 'https://api.mainnet-beta.solana.com',
};

const ALLOWED_RPC_HOSTS = new Set([
  'api.mainnet-beta.solana.com',
  'api.devnet.solana.com',
  'api.testnet.solana.com',
]);

const BUNDLR_BY_NETWORK: Record<string, string> = {
  'mainnet-beta': 'https://node1.bundlr.network',
  devnet: 'https://devnet.bundlr.network',
};

const ALLOWED_BUNDLR_HOSTS = new Set(
  Object.values(BUNDLR_BY_NETWORK).map((url) => new URL(url).hostname)
);

function sanitizeRpcUrl(network: string, candidate?: string): string {
  const fallback = DEFAULT_RPC[network as keyof typeof DEFAULT_RPC] || DEFAULT_RPC.devnet;

  if (!candidate) return fallback;

  try {
    const url = new URL(candidate);
    if (!ALLOWED_RPC_HOSTS.has(url.hostname)) {
      // Log when fallback is used for security monitoring
      console.warn(`[SECURITY] Blocked RPC URL from allowlist: ${candidate}. Using fallback: ${fallback}`);
      return fallback;
    }
    return url.toString();
  } catch {
    console.warn(`[SECURITY] Invalid RPC URL format: ${candidate}. Using fallback: ${fallback}`);
    return fallback;
  }
}

function sanitizeBundlrUrl(network: string, candidate?: string): string {
  const fallback = BUNDLR_BY_NETWORK[network] || BUNDLR_BY_NETWORK.devnet;

  if (!candidate) return fallback;

  try {
    const url = new URL(candidate);
    if (!url.protocol.startsWith('http') || !ALLOWED_BUNDLR_HOSTS.has(url.hostname)) {
      // Log when fallback is used for security monitoring
      console.warn(`[SECURITY] Blocked Bundlr URL from allowlist: ${candidate}. Using fallback: ${fallback}`);
      return fallback;
    }
    return url.toString();
  } catch {
    console.warn(`[SECURITY] Invalid Bundlr URL format: ${candidate}. Using fallback: ${fallback}`);
    return fallback;
  }
}

/**
 * Create a Solana connection based on environment
 */
export function createSolanaConnection(): Connection {
  const network = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet';
  const rpcUrl = sanitizeRpcUrl(
    network,
    network === 'mainnet-beta'
      ? process.env.NEXT_PUBLIC_SOLANA_RPC_URL
      : process.env.NEXT_PUBLIC_SOLANA_RPC_URL
  );
  
  return new Connection(rpcUrl, 'confirmed');
}

/**
 * Initialize Metaplex with wallet identity
 */
export async function initializeMetaplexWithWallet(
  connection?: Connection
): Promise<{ metaplex: Metaplex; publicKey: any }> {
  // Get Solana wallet
  const solana = getSolanaWallet();

  if (!solana || !solana.publicKey) {
    throw new Error('No Solana wallet found. Please install a Solana wallet extension.');
  }

  // Ensure wallet is connected
  if (!solana.isConnected) {
    await solana.connect();
  }

  // Create connection if not provided
  const conn = connection || createSolanaConnection();

  // Get network from environment
  const network = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet';
  
  // Configure Bundlr endpoint based on network
  const bundlrAddress = sanitizeBundlrUrl(
    network,
    process.env.BUNDLR_PROVIDER_URL
  );

  // Initialize Metaplex with Irys (formerly Bundlr) storage
  const metaplex = Metaplex.make(conn).use(
    irysStorage({
      address: bundlrAddress,
      providerUrl: conn.rpcEndpoint,
      timeout: 60000, // 60 second timeout
    })
  );

  // Create wallet identity driver
  const walletIdentity = {
    publicKey: solana.publicKey,
    signMessage: async (message: Uint8Array) => {
      const signed = await solana.signMessage(message, 'utf8');
      return signed.signature;
    },
    signTransaction: async (transaction: any) => {
      const signed = await solana.signTransaction(transaction);
      return signed;
    },
    signAllTransactions: async (transactions: any[]) => {
      const signed = await solana.signAllTransactions(transactions);
      return signed;
    },
  };

  // Set the identity
  metaplex.identity().setDriver(walletIdentity as any);

  return {
    metaplex,
    publicKey: solana.publicKey,
  };
}

/**
 * Ensure wallet is connected, throw error if not available
 */
export async function ensureWalletConnected(): Promise<void> {
  const solana = getSolanaWallet();

  if (!solana) {
    throw new Error('No Solana wallet found. Please install a Solana wallet extension.');
  }

  if (!solana.isConnected) {
    await solana.connect();
  }

  if (!solana.publicKey) {
    throw new Error('Wallet is not connected. Please connect your wallet.');
  }
}
