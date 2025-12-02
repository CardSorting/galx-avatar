'use client';

import { getSupabaseClient } from './client';
import type { GenerationUsage, SubscriptionTier } from '@/types/database';
import { format } from 'date-fns';

const GENERATION_LIMITS: Record<SubscriptionTier, number> = {
  free: 20,
  pro: 200,
  studio: Infinity,
};

const EDIT_LIMITS: Record<SubscriptionTier, number> = {
  free: 50,
  pro: 500,
  studio: Infinity,
};

/**
 * Usage tracking service for freemium gating
 */
class UsageService {
  private supabase = getSupabaseClient();

  private getCurrentMonth(): string {
    return format(new Date(), 'yyyy-MM');
  }

  /**
   * Get current month's usage for a user
   */
  async getUsage(userId: string): Promise<GenerationUsage | null> {
    const month = this.getCurrentMonth();

    const { data, error } = await this.supabase
      .from('generation_usage')
      .select('*')
      .eq('user_id', userId)
      .eq('month', month)
      .maybeSingle();

    if (error) {
      console.error('Failed to fetch usage:', error);
      return null;
    }

    return data;
  }

  /**
   * Check if user can generate (hasn't hit limit)
   */
  async canGenerate(userId: string, tier: SubscriptionTier): Promise<{
    allowed: boolean;
    used: number;
    limit: number;
    remaining: number;
  }> {
    const usage = await this.getUsage(userId);
    const used = usage?.generation_count ?? 0;
    const limit = GENERATION_LIMITS[tier];
    const remaining = Math.max(0, limit - used);

    return {
      allowed: used < limit,
      used,
      limit,
      remaining,
    };
  }

  /**
   * Check if user can edit
   */
  async canEdit(userId: string, tier: SubscriptionTier): Promise<{
    allowed: boolean;
    used: number;
    limit: number;
    remaining: number;
  }> {
    const usage = await this.getUsage(userId);
    const used = usage?.edit_count ?? 0;
    const limit = EDIT_LIMITS[tier];
    const remaining = Math.max(0, limit - used);

    return {
      allowed: used < limit,
      used,
      limit,
      remaining,
    };
  }

  /**
   * Increment generation count
   */
  async incrementGenerationCount(userId: string): Promise<void> {
    const month = this.getCurrentMonth();

    // Try to upsert
    const { error } = await this.supabase.rpc('increment_generation_count', {
      p_user_id: userId,
      p_month: month,
    });

    // Fallback if RPC doesn't exist
    if (error) {
      const { data: existing } = await this.supabase
        .from('generation_usage')
        .select('generation_count')
        .eq('user_id', userId)
        .eq('month', month)
        .maybeSingle();

      if (existing) {
        await this.supabase
          .from('generation_usage')
          .update({ generation_count: existing.generation_count + 1 })
          .eq('user_id', userId)
          .eq('month', month);
      } else {
        await this.supabase
          .from('generation_usage')
          .insert({
            user_id: userId,
            month,
            generation_count: 1,
            edit_count: 0,
          });
      }
    }
  }

  /**
   * Increment edit count
   * Uses RPC function for atomic operation (consistent with incrementGenerationCount)
   */
  async incrementEditCount(userId: string): Promise<void> {
    const month = this.getCurrentMonth();

    // Try to use RPC function first (atomic and more efficient)
    const { error } = await this.supabase.rpc('increment_edit_count', {
      p_user_id: userId,
      p_month: month,
    });

    // Fallback if RPC doesn't exist (shouldn't happen in production)
    if (error) {
      const { data: existing } = await this.supabase
        .from('generation_usage')
        .select('edit_count')
        .eq('user_id', userId)
        .eq('month', month)
        .maybeSingle();

      if (existing) {
        await this.supabase
          .from('generation_usage')
          .update({ edit_count: existing.edit_count + 1 })
          .eq('user_id', userId)
          .eq('month', month);
      } else {
        await this.supabase
          .from('generation_usage')
          .insert({
            user_id: userId,
            month,
            generation_count: 0,
            edit_count: 1,
          });
      }
    }
  }

  /**
   * Get usage stats for display
   */
  async getUsageStats(userId: string, tier: SubscriptionTier): Promise<{
    generations: { used: number; limit: number; percentage: number };
    edits: { used: number; limit: number; percentage: number };
  }> {
    const usage = await this.getUsage(userId);
    
    const genLimit = GENERATION_LIMITS[tier];
    const editLimit = EDIT_LIMITS[tier];
    const genUsed = usage?.generation_count ?? 0;
    const editUsed = usage?.edit_count ?? 0;

    return {
      generations: {
        used: genUsed,
        limit: genLimit === Infinity ? -1 : genLimit,
        percentage: genLimit === Infinity ? 0 : Math.min(100, (genUsed / genLimit) * 100),
      },
      edits: {
        used: editUsed,
        limit: editLimit === Infinity ? -1 : editLimit,
        percentage: editLimit === Infinity ? 0 : Math.min(100, (editUsed / editLimit) * 100),
      },
    };
  }
}

export const usageService = new UsageService();

