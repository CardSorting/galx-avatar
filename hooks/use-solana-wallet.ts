'use client';

import { useState, useCallback, useEffect } from 'react';
import { getSupabaseClient } from '@/lib/supabase/client';

// Type definitions for Solana wallet
interface SolanaWindow extends Window {
  solana?: {
    isPhantom?: boolean;
    isConnected: boolean;
    publicKey?: {
      toString: () => string;
    };
    connect: () => Promise<{ publicKey: { toString: () => string } }>;
    disconnect: () => Promise<void>;
    signMessage: (message: Uint8Array, encoding: 'utf8') => Promise<{ signature: Uint8Array }>;
  };
  phantom?: {
    solana?: SolanaWindow['solana'];
  };
  braveSolana?: SolanaWindow['solana'];
}

declare const window: SolanaWindow;

export interface UseSolanaWalletReturn {
  isWalletInstalled: boolean;
  isConnected: boolean;
  walletAddress: string | null;
  balance: number | null; // Balance in SOL
  isLoading: boolean;
  isCheckingBalance: boolean;
  error: string | null;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  signIn: () => Promise<{ success: boolean; error?: string }>;
  refreshBalance: () => Promise<void>;
}

/**
 * Custom hook for managing Solana wallet authentication
 * Handles wallet detection, connection, and Supabase authentication
 */
export function useSolanaWallet(): UseSolanaWalletReturn {
  const [isWalletInstalled, setIsWalletInstalled] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingBalance, setIsCheckingBalance] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Detect wallet on mount
  useEffect(() => {
    const checkWallet = () => {
      const solana = window.solana || window.phantom?.solana || window.braveSolana;
      setIsWalletInstalled(!!solana);
      
      if (solana) {
        setIsConnected(solana.isConnected || false);
        if (solana.publicKey) {
          setWalletAddress(solana.publicKey.toString());
        }
      }
    };

    checkWallet();

    // Listen for wallet connection changes
    const handleConnect = () => {
      const solana = window.solana || window.phantom?.solana || window.braveSolana;
      if (solana?.publicKey) {
        setIsConnected(true);
        setWalletAddress(solana.publicKey.toString());
      }
    };

    const handleDisconnect = () => {
      setIsConnected(false);
      setWalletAddress(null);
    };

    const solana = window.solana || window.phantom?.solana || window.braveSolana;
    if (solana && typeof (solana as any).on === 'function') {
      (solana as any).on('connect', handleConnect);
      (solana as any).on('disconnect', handleDisconnect);
    }

    return () => {
      if (solana && typeof (solana as any).off === 'function') {
        (solana as any).off('connect', handleConnect);
        (solana as any).off('disconnect', handleDisconnect);
      }
    };
  }, []);

  const connect = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const solana = window.solana || window.phantom?.solana || window.braveSolana;
      
      if (!solana) {
        throw new Error('No Solana wallet found. Please install Phantom, Solflare, or another Solana wallet.');
      }

      const response = await solana.connect();
      setIsConnected(true);
      const address = response.publicKey.toString();
      setWalletAddress(address);
      
      // Store connected wallet for auto-connect
      localStorage.setItem('lastConnectedWallet', address);
      localStorage.setItem('walletAutoConnect', 'true');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to connect wallet';
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const disconnect = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const solana = window.solana || window.phantom?.solana || window.braveSolana;
      
      if (solana && solana.isConnected) {
        await solana.disconnect();
        setIsConnected(false);
        setWalletAddress(null);
        // Clear stored wallet info on explicit disconnect
        localStorage.removeItem('lastConnectedWallet');
        localStorage.setItem('walletAutoConnect', 'false');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to disconnect wallet';
      setError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const signIn = useCallback(async (): Promise<{ success: boolean; error?: string }> => {
    try {
      setIsLoading(true);
      setError(null);

      const supabase = getSupabaseClient();
      const solana = window.solana || window.phantom?.solana || window.braveSolana;

      if (!solana) {
        throw new Error('No Solana wallet found. Please install a Solana wallet extension.');
      }

      // Ensure wallet is connected
      if (!solana.isConnected && !solana.publicKey) {
        await connect();
      }

      // Fetch server-issued nonce for enhanced security
      let statement = 'I accept the Terms of Service and Privacy Policy at https://dreambeesart.com/terms';
      try {
        const nonceResponse = await fetch('/api/auth/wallet-nonce', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        });
        
        if (nonceResponse.ok) {
          const { nonce, statement: serverStatement } = await nonceResponse.json();
          if (nonce && serverStatement) {
            statement = `${serverStatement}\n\nNonce: ${nonce}`;
          }
        }
      } catch (nonceError) {
        // If nonce fetch fails, continue with default statement (backward compatibility)
        console.warn('Failed to fetch nonce, using default statement:', nonceError);
      }

      // Sign in with Supabase using Web3 authentication
      // Create adapter to match Supabase's expected wallet interface
      const walletAdapter = {
        ...solana,
        publicKey: solana.publicKey ? {
          toBase58: () => solana.publicKey!.toString(),
          toString: () => solana.publicKey!.toString(),
        } : null,
      };
      
      const { data, error: authError } = await supabase.auth.signInWithWeb3({
        chain: 'solana',
        statement,
        wallet: walletAdapter as any,
      });

      if (authError) {
        throw authError;
      }

      return { success: true };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to sign in with Solana wallet';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsLoading(false);
    }
  }, [connect]);

  // Fetch wallet balance
  const refreshBalance = useCallback(async () => {
    if (!isConnected || !walletAddress) {
      setBalance(null);
      return;
    }

    try {
      setIsCheckingBalance(true);
      const { Connection, PublicKey } = await import('@solana/web3.js');
      const network = process.env.NEXT_PUBLIC_SOLANA_NETWORK || 'devnet';
      const rpcUrl = network === 'mainnet-beta' 
        ? process.env.NEXT_PUBLIC_SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com'
        : 'https://api.devnet.solana.com';
      
      const connection = new Connection(rpcUrl, 'confirmed');
      const balanceLamports = await connection.getBalance(new PublicKey(walletAddress));
      setBalance(balanceLamports / 1e9); // Convert lamports to SOL
    } catch (err) {
      console.error('Failed to fetch balance:', err);
      setBalance(null);
    } finally {
      setIsCheckingBalance(false);
    }
  }, [isConnected, walletAddress]);

  // Auto-fetch balance when wallet connects
  useEffect(() => {
    if (isConnected && walletAddress) {
      // Initial balance fetch
      refreshBalance();
      
      // Refresh balance every 10 seconds
      const interval = setInterval(() => {
        refreshBalance().catch(err => {
          // Silent fail for background refresh
          console.debug('Background balance refresh failed:', err);
        });
      }, 10000);
      
      return () => clearInterval(interval);
    } else {
      setBalance(null);
    }
  }, [isConnected, walletAddress, refreshBalance]);

  return {
    isWalletInstalled,
    isConnected,
    walletAddress,
    balance,
    isLoading,
    isCheckingBalance,
    error,
    connect,
    disconnect,
    signIn,
    refreshBalance,
  };
}

