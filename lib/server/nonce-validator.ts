/**
 * Nonce Validation Utility
 * 
 * Validates wallet authentication nonces to prevent replay attacks
 * and ensure nonces are used within their validity period
 */

import { createAdminClient } from '@/lib/supabase/server';
import { getLogger } from './structured-logger';

export interface NonceValidationResult {
  valid: boolean;
  reason?: string;
  nonceRecord?: {
    id: string;
    origin: string;
    expiresAt: Date;
    usedAt: Date | null;
  };
}

/**
 * Validates a nonce for wallet authentication
 * 
 * @param nonce - The nonce to validate
 * @param origin - The origin that should match the nonce
 * @param ipAddress - Optional IP address for additional validation
 * @returns Validation result with reason if invalid
 */
export async function validateNonce(
  nonce: string,
  origin?: string,
  ipAddress?: string
): Promise<NonceValidationResult> {
  const logger = getLogger();
  
  if (!nonce || nonce.length !== 64) { // 32 bytes hex = 64 chars
    return {
      valid: false,
      reason: 'Invalid nonce format',
    };
  }

  try {
    const admin = await createAdminClient();
    
    // Find the nonce record
    const queryResult = admin
      .from('wallet_nonces' as any)
      .select('id, nonce, origin, ip_address, expires_at, used_at')
      .eq('nonce', nonce)
      .single();
    
    const result = await (queryResult as unknown as Promise<{
      data: {
        id: string;
        nonce: string;
        origin: string;
        ip_address: string | null;
        expires_at: string;
        used_at: string | null;
      } | null;
      error: any;
    }>);

    const { data: nonceRecord, error: fetchError } = result;

    if (fetchError || !nonceRecord) {
      logger.warn('Nonce not found', { nonce: nonce.substring(0, 8) + '...' });
      return {
        valid: false,
        reason: 'Nonce not found',
      };
    }

    // Check if nonce has already been used
    if (nonceRecord.used_at) {
      logger.warn('Nonce already used', {
        nonceId: nonceRecord.id,
        usedAt: nonceRecord.used_at,
      });
      return {
        valid: false,
        reason: 'Nonce has already been used',
        nonceRecord: {
          id: nonceRecord.id,
          origin: nonceRecord.origin,
          expiresAt: new Date(nonceRecord.expires_at),
          usedAt: nonceRecord.used_at ? new Date(nonceRecord.used_at) : null,
        },
      };
    }

    // Check if nonce has expired
    const expiresAt = new Date(nonceRecord.expires_at);
    if (expiresAt < new Date()) {
      logger.warn('Nonce expired', {
        nonceId: nonceRecord.id,
        expiresAt: expiresAt.toISOString(),
      });
      return {
        valid: false,
        reason: 'Nonce has expired',
        nonceRecord: {
          id: nonceRecord.id,
          origin: nonceRecord.origin,
          expiresAt,
          usedAt: null,
        },
      };
    }

    // Optional: Validate origin matches (if provided)
    if (origin && nonceRecord.origin !== origin) {
      logger.warn('Nonce origin mismatch', {
        nonceId: nonceRecord.id,
        expectedOrigin: nonceRecord.origin,
        providedOrigin: origin,
      });
      // In production, this might be strict, but for now we'll allow it
      // to handle cases where origin might differ slightly
    }

    // Optional: Validate IP address matches (if provided)
    if (ipAddress && nonceRecord.ip_address && nonceRecord.ip_address !== ipAddress) {
      logger.warn('Nonce IP mismatch', {
        nonceId: nonceRecord.id,
        expectedIp: nonceRecord.ip_address,
        providedIp: ipAddress,
      });
      // IP might differ due to proxies, so we'll log but not fail
    }

    return {
      valid: true,
      nonceRecord: {
        id: nonceRecord.id,
        origin: nonceRecord.origin,
        expiresAt,
        usedAt: null,
      },
    };
  } catch (error) {
    const logger = getLogger();
    logger.error('Error validating nonce', error);
    return {
      valid: false,
      reason: 'Validation error',
    };
  }
}

/**
 * Marks a nonce as used
 * 
 * @param nonceId - The ID of the nonce record
 */
export async function markNonceAsUsed(nonceId: string): Promise<void> {
  const logger = getLogger();
  
  try {
    const admin = await createAdminClient();
    
    const queryResult = admin
      .from('wallet_nonces' as any)
      .update({ used_at: new Date().toISOString() })
      .eq('id', nonceId);
    
    const result = await (queryResult as unknown as Promise<{ error: any }>);

    const { error } = result;

    if (error) {
      logger.error('Failed to mark nonce as used', error, { nonceId });
      throw error;
    }
  } catch (error) {
    logger.error('Error marking nonce as used', error, { nonceId });
    throw error;
  }
}

