/**
 * NFT Drop Types
 * Types for Metaplex Candy Machine drops
 */

export interface NFTDrop {
  id: string;
  user_id: string;
  collection_id: string;
  candy_machine_address: string | null;
  collection_address: string | null;
  collection_update_authority: string | null;
  name: string;
  description: string | null;
  image_url: string | null;
  supply: number;
  minted_count: number;
  price_sol: number;
  start_date: string | null;
  end_date: string | null;
  is_active: boolean;
  metadata_uri: string | null;
  // Monetization fields
  creation_fee: number | null;
  creation_fee_paid: boolean;
  creation_fee_payment_method: 'stripe' | 'sol' | 'free_promo' | null;
  creation_fee_transaction_id: string | null;
  creation_fee_paid_at: string | null;
  subscription_tier_at_creation: 'free' | 'pro' | 'studio';
  created_at: string;
  updated_at: string;
}

export interface NFTDropInsert {
  id?: string;
  user_id: string;
  collection_id: string;
  candy_machine_address?: string | null;
  collection_address?: string | null;
  collection_update_authority?: string | null;
  name: string;
  description?: string | null;
  image_url?: string | null;
  supply: number;
  minted_count?: number;
  price_sol?: number;
  start_date?: string | null;
  end_date?: string | null;
  is_active?: boolean;
  metadata_uri?: string | null;
  // Monetization fields
  creation_fee?: number | null;
  creation_fee_paid?: boolean;
  creation_fee_payment_method?: 'stripe' | 'sol' | 'free_promo' | null;
  creation_fee_transaction_id?: string | null;
  creation_fee_paid_at?: string | null;
  subscription_tier_at_creation?: 'free' | 'pro' | 'studio';
  created_at?: string;
  updated_at?: string;
}

export interface NFTDropUpdate {
  name?: string;
  description?: string | null;
  image_url?: string | null;
  supply?: number;
  minted_count?: number;
  price_sol?: number;
  start_date?: string | null;
  end_date?: string | null;
  is_active?: boolean;
  metadata_uri?: string | null;
  candy_machine_address?: string | null;
  collection_address?: string | null;
  collection_update_authority?: string | null;
}

export type DropStatus = 'upcoming' | 'active' | 'ended' | 'sold_out';

export interface DropStatusInfo {
  status: DropStatus;
  canMint: boolean;
  reason?: string;
  timeUntilStart?: number; // milliseconds
  timeUntilEnd?: number; // milliseconds
  remainingSupply: number;
}

export interface CreateDropParams {
  collectionId: string;
  name: string;
  description?: string;
  imageUrl?: string;
  supply: number;
  priceSol: number;
  startDate?: Date;
  endDate?: Date;
}

export interface CandyMachineConfig {
  price: number; // in lamports
  number: number; // total supply
  goLiveDate: number | null; // unix timestamp
  endSettings: {
    endSettingType: { date?: number };
  } | null;
  hiddenSettings: null;
  whitelistMintSettings: null;
  gatekeeper: null;
  solTreasuryAccount: string;
  splTokenAccount: null;
  splToken: null;
  retainAuthority: boolean;
  mutable: boolean;
  creators: Array<{
    address: string;
    verified: boolean;
    share: number;
  }>;
}

export interface MintResult {
  success: boolean;
  mintAddress?: string;
  signature?: string;
  error?: string;
}

