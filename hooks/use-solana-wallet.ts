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
  isLoading: boolean;
  error: string | null;
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  signIn: () => Promise<{ success: boolean; error?: string }>;
}

/**
 * Custom hook for managing Solana wallet authentication
 * Handles wallet detection, connection, and Supabase authentication
 */
export function useSolanaWallet(): UseSolanaWalletReturn {
  const [isWalletInstalled, setIsWalletInstalled] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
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
    if (solana && typeof solana.on === 'function') {
      solana.on('connect', handleConnect);
      solana.on('disconnect', handleDisconnect);
    }

    return () => {
      if (solana && typeof solana.off === 'function') {
        solana.off('connect', handleConnect);
        solana.off('disconnect', handleDisconnect);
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
      setWalletAddress(response.publicKey.toString());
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

      // Sign in with Supabase using Web3 authentication
      const { data, error: authError } = await supabase.auth.signInWithWeb3({
        chain: 'solana',
        statement: 'I accept the Terms of Service and Privacy Policy at https://dreambeesart.com/terms',
        wallet: solana,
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

  return {
    isWalletInstalled,
    isConnected,
    walletAddress,
    isLoading,
    error,
    connect,
    disconnect,
    signIn,
  };
}

