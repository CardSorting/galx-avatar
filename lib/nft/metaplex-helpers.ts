/**
 * Metaplex Helper Utilities
 * Shared utilities for initializing Metaplex with wallet identity
 */

import { Connection } from '@solana/web3.js';
import { Metaplex, bundlrStorage } from '@metaplex-foundation/js';

/**
 * Get Solana wallet from window
 */
export function getSolanaWallet(): any {
  return (window as any).solana || 
         (window as any).phantom?.solana || 
         (window as any).braveSolana;
}

/**
 * Create a Solana connection based on environment
 */
export function createSolanaConnection(): Connection {
  const network = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet';
  const rpcUrl = network === 'mainnet-beta' 
    ? process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com'
    : 'https://api.devnet.solana.com';
  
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
  const bundlrAddress = network === 'mainnet-beta'
    ? process.env.BUNDLR_PROVIDER_URL || 'https://node1.bundlr.network'
    : 'https://devnet.bundlr.network';

  // Initialize Metaplex with Bundlr storage
  const metaplex = Metaplex.make(conn).use(
    bundlrStorage({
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

