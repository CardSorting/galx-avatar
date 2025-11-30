import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient, createClient } from '@/lib/supabase/server';
import { fetchCandyMachineMintedCount } from '@/lib/candy-machine';
import { validateCSRF } from '@/lib/server/csrf-validation';
import { createRequestLogger, logRequestStart, logRequestEnd, logRequestError } from '@/lib/server/structured-logger';
import { handleApiError, createErrorResponse } from '@/lib/server/api-validation';

/**
 * Monitor on-chain vs DB supply deltas
 * This endpoint checks for discrepancies between on-chain minted count
 * and database minted_count for all active drops
 * 
 * Requires authentication - only authenticated users can access
 */
export async function GET(request: NextRequest) {
  const requestId = logRequestStart(request);
  const logger = createRequestLogger(request);
  const startTime = Date.now();
  
  try {
    // Authenticate user (this is an admin/monitoring endpoint)
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return createErrorResponse('Unauthorized', 'Authentication required', 401);
    }

    const admin = await createAdminClient();
    
    // Get all active drops with candy machine addresses
    const { data: drops, error: dropsError } = await (admin
      .from('nft_drops' as any)
      .select('*')
      .eq('is_active', true)
      .not('candy_machine_address', 'is', null) as unknown as Promise<{ data: any[]; error: any }>);

    if (dropsError) {
      return createErrorResponse('Internal Server Error', 'Failed to fetch drops', 500);
    }

    const alerts: Array<{
      dropId: string;
      dropName: string;
      onChainMinted: number;
      dbMinted: number;
      delta: number;
      severity: 'warning' | 'critical';
      message: string;
    }> = [];

    // Check each drop
    for (const drop of drops || []) {
      try {
        const onChainMinted = await fetchCandyMachineMintedCount(
          drop.candy_machine_address
        ).catch(() => null);

        if (onChainMinted === null) {
          // Can't fetch on-chain count - log but don't alert
          logger.warn('Could not fetch on-chain count for drop', { dropId: drop.id });
          continue;
        }

        const dbMinted = drop.minted_count || 0;
        const delta = onChainMinted - dbMinted;

        // Alert if there's a significant delta
        // Critical: DB is more than 10% behind or ahead
        // Warning: DB is more than 5% behind or ahead
        const maxSupply = drop.supply || 1;
        const deltaPercent = Math.abs(delta) / maxSupply;

        if (deltaPercent > 0.1 || Math.abs(delta) > 10) {
          alerts.push({
            dropId: drop.id,
            dropName: drop.name,
            onChainMinted,
            dbMinted,
            delta,
            severity: deltaPercent > 0.1 || Math.abs(delta) > 50 ? 'critical' : 'warning',
            message: `Supply delta detected: On-chain has ${onChainMinted} mints, DB has ${dbMinted} (delta: ${delta > 0 ? '+' : ''}${delta})`,
          });
        }

        // Log the delta for monitoring (even if not alert-worthy)
        if (delta !== 0) {
          logger.info('Supply delta detected', {
            dropId: drop.id,
            dropName: drop.name,
            onChainMinted,
            dbMinted,
            delta,
          });
        }
      } catch (error) {
        logger.error(`Error checking drop ${drop.id}`, error, { dropId: drop.id });
      }
    }

    const duration = Date.now() - startTime;
    logRequestEnd(request, 200, duration);
    
    return NextResponse.json({
      success: true,
      checkedDrops: drops?.length || 0,
      alerts,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    logRequestError(request, error, 500, duration);
    return handleApiError(error);
  }
}

/**
 * POST endpoint to manually check a specific drop
 * Requires authentication - only authenticated users can access
 */
export async function POST(request: NextRequest) {
  const requestId = logRequestStart(request);
  const logger = createRequestLogger(request);
  const startTime = Date.now();
  
  try {
    // CSRF protection: validate origin
    const csrfError = validateCSRF(request);
    if (csrfError) {
      return csrfError;
    }

    // Authenticate user (this is an admin/monitoring endpoint)
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return createErrorResponse('Unauthorized', 'Authentication required', 401);
    }

    const { dropId } = await request.json();

    if (!dropId) {
      return createErrorResponse('Bad Request', 'dropId is required', 400);
    }

    const admin = await createAdminClient();
    const { data: drop, error: dropError } = await (admin
      .from('nft_drops' as any)
      .select('*')
      .eq('id', dropId)
      .single() as unknown as Promise<{ data: any; error: any }>);

    if (dropError || !drop) {
      return createErrorResponse('Not Found', 'Drop not found', 404);
    }

    if (!drop.candy_machine_address) {
      return createErrorResponse('Bad Request', 'Drop does not have a candy machine address', 400);
    }

    const onChainMinted = await fetchCandyMachineMintedCount(
      drop.candy_machine_address
    ).catch(() => null);

    if (onChainMinted === null) {
      return createErrorResponse('Internal Server Error', 'Failed to fetch on-chain minted count', 500);
    }

    const dbMinted = drop.minted_count || 0;
    const delta = onChainMinted - dbMinted;
    const maxSupply = drop.supply || 1;
    const deltaPercent = Math.abs(delta) / maxSupply;

    const severity = deltaPercent > 0.1 || Math.abs(delta) > 50 ? 'critical' : 
                     deltaPercent > 0.05 || Math.abs(delta) > 10 ? 'warning' : 
                     'info';

    const duration = Date.now() - startTime;
    logRequestEnd(request, 200, duration);
    
    return NextResponse.json({
      success: true,
      dropId: drop.id,
      dropName: drop.name,
      onChainMinted,
      dbMinted,
      delta,
      deltaPercent: (deltaPercent * 100).toFixed(2) + '%',
      severity,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    logRequestError(request, error, 500, duration);
    return handleApiError(error);
  }
}

