/**
 * Drops Service
 * Handles database operations and business logic for NFT drops
 * This is separate from candy-machine blockchain operations
 */

import { getSupabaseClient } from '@/lib/supabase/client';
import type { NFTDrop, NFTDropInsert, NFTDropUpdate, DropStatusInfo, DropStatus } from '@/types/drops';

export class DropsService {
  private get supabase() {
    return getSupabaseClient();
  }

  /**
   * Create a new drop record in the database
   */
  async createDrop(drop: NFTDropInsert): Promise<NFTDrop> {
    const { data, error } = await (this.supabase
      .from('nft_drops' as any)
      .insert(drop)
      .select()
      .single() as unknown as Promise<{ data: NFTDrop | null; error: any }>);

    if (error) {
      throw new Error(`Failed to create drop: ${error.message}`);
    }

    if (!data) {
      throw new Error('Failed to create drop: No data returned');
    }

    return data;
  }

  /**
   * Get a drop by ID
   */
  async getDrop(dropId: string): Promise<NFTDrop | null> {
    const { data, error } = await (this.supabase
      .from('nft_drops' as any)
      .select('*')
      .eq('id', dropId)
      .single() as unknown as Promise<{ data: NFTDrop | null; error: any }>);

    if (error) {
      if (error.code === 'PGRST116') {
        return null; // Not found
      }
      throw new Error(`Failed to fetch drop: ${error.message}`);
    }

    return data;
  }

  /**
   * Get a drop by Candy Machine address
   */
  async getDropByCandyMachineAddress(address: string): Promise<NFTDrop | null> {
    const { data, error } = await (this.supabase
      .from('nft_drops' as any)
      .select('*')
      .eq('candy_machine_address', address)
      .single() as unknown as Promise<{ data: NFTDrop | null; error: any }>);

    if (error) {
      if (error.code === 'PGRST116') {
        return null;
      }
      throw new Error(`Failed to fetch drop: ${error.message}`);
    }

    return data;
  }

  /**
   * Get all drops for a user
   */
  async getUserDrops(userId: string): Promise<NFTDrop[]> {
    const { data, error } = await (this.supabase
      .from('nft_drops' as any)
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }) as unknown as Promise<{ data: NFTDrop[] | null; error: any }>);

    if (error) {
      throw new Error(`Failed to fetch drops: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Get all active public drops
   */
  async getActiveDrops(): Promise<NFTDrop[]> {
    const { data, error } = await (this.supabase
      .from('nft_drops' as any)
      .select('*')
      .eq('is_active', true)
      .order('start_date', { ascending: true, nullsFirst: false }) as unknown as Promise<{ data: NFTDrop[] | null; error: any }>);

    if (error) {
      throw new Error(`Failed to fetch active drops: ${error.message}`);
    }

    return data || [];
  }

  /**
   * Update a drop
   */
  async updateDrop(dropId: string, updates: NFTDropUpdate): Promise<NFTDrop> {
    const { data, error } = await (this.supabase
      .from('nft_drops' as any)
      .update(updates)
      .eq('id', dropId)
      .select()
      .single() as unknown as Promise<{ data: NFTDrop | null; error: any }>);

    if (error) {
      throw new Error(`Failed to update drop: ${error.message}`);
    }

    if (!data) {
      throw new Error('Failed to update drop: No data returned');
    }

    return data;
  }

  /**
   * Record a successful mint using a confirmed Solana signature.
   * Uses a server-side endpoint to verify the transaction before updating DB.
   */
  async recordMintProof(params: {
    dropId: string;
    signature: string;
    candyMachineAddress: string;
  }): Promise<NFTDrop> {
    const response = await fetch('/api/drops/mint-proof', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        dropId: params.dropId,
        signature: params.signature,
        candyMachineAddress: params.candyMachineAddress,
      }),
    });

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        payload?.error || 'Failed to record mint on server'
      );
    }

    return payload.drop as NFTDrop;
  }

  /**
   * Delete a drop
   */
  async deleteDrop(dropId: string): Promise<void> {
    const { error } = await (this.supabase
      .from('nft_drops' as any)
      .delete()
      .eq('id', dropId) as unknown as Promise<{ error: any }>);

    if (error) {
      throw new Error(`Failed to delete drop: ${error.message}`);
    }
  }

  /**
   * Get drop status information (business logic)
   */
  getDropStatus(drop: NFTDrop): DropStatusInfo {
    const now = new Date().getTime();
    const startDate = drop.start_date ? new Date(drop.start_date).getTime() : null;
    const endDate = drop.end_date ? new Date(drop.end_date).getTime() : null;
    const remainingSupply = drop.supply - drop.minted_count;

    let status: DropStatus;
    let canMint = false;
    let reason: string | undefined;
    let timeUntilStart: number | undefined;
    let timeUntilEnd: number | undefined;

    // Check if sold out
    if (remainingSupply <= 0) {
      status = 'sold_out';
      reason = 'All NFTs have been minted';
    }
    // Check if not started
    else if (startDate && now < startDate) {
      status = 'upcoming';
      reason = 'Drop has not started yet';
      timeUntilStart = startDate - now;
    }
    // Check if ended
    else if (endDate && now > endDate) {
      status = 'ended';
      reason = 'Drop has ended';
    }
    // Check if active
    else if (drop.is_active && (!startDate || now >= startDate) && (!endDate || now <= endDate)) {
      status = 'active';
      canMint = true;
      if (endDate) {
        timeUntilEnd = endDate - now;
      }
    }
    // Otherwise inactive
    else {
      status = 'ended';
      reason = 'Drop is not active';
    }

    return {
      status,
      canMint,
      reason,
      timeUntilStart,
      timeUntilEnd,
      remainingSupply,
    };
  }

  /**
   * Get avatars for a collection (used when creating drop)
   */
  async getCollectionAvatars(collectionId: string): Promise<Array<{
    id: string;
    image_url: string;
    prompt: string;
  }>> {
    const { data, error } = await this.supabase
      .from('collection_avatars')
      .select(`
        avatar_id,
        avatars!inner (
          id,
          image_url,
          prompt
        )
      `)
      .eq('collection_id', collectionId)
      .order('order_index', { ascending: true });

    if (error) {
      throw new Error(`Failed to fetch collection avatars: ${error.message}`);
    }

    return (data || []).map((item: any) => ({
      id: item.avatars.id,
      image_url: item.avatars.image_url,
      prompt: item.avatars.prompt,
    }));
  }
}

export const dropsService = new DropsService();
