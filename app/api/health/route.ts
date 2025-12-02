import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getLogger } from '@/lib/server/structured-logger';

/**
 * Health check endpoint for Cloud Run
 * Used by Cloud Run to verify the service is running
 * Includes dependency checks for database connectivity
 */
export async function GET() {
  const logger = getLogger();
  const startTime = Date.now();

  const healthStatus = {
    status: 'healthy' as 'healthy' | 'unhealthy',
    timestamp: new Date().toISOString(),
    service: 'avatar-forge',
    version: process.env.NEXT_PUBLIC_APP_VERSION || 'unknown',
    checks: {
      database: { status: 'unknown' as 'ok' | 'error' | 'unknown', error: null as string | null },
      environment: { status: 'ok' as 'ok' | 'error', missing: [] as string[] },
    },
  };

  try {
    // Check required environment variables (public only - secrets are checked separately)
    const requiredEnvVars = [
      'NEXT_PUBLIC_SUPABASE_URL',
      'NEXT_PUBLIC_SUPABASE_ANON_KEY',
    ];

    const missingEnvVars = requiredEnvVars.filter((key) => !process.env[key]);
    
    if (missingEnvVars.length > 0) {
      healthStatus.checks.environment.status = 'error';
      healthStatus.checks.environment.missing = missingEnvVars;
      healthStatus.status = 'unhealthy';
    }

    // Check database connectivity (with timeout)
    try {
      const supabase = await createClient();
      const { error } = await Promise.race([
        supabase.from('profiles').select('count').limit(1),
        new Promise<{ error: Error }>((_, reject) =>
          setTimeout(() => reject(new Error('Database check timeout')), 5000)
        ),
      ]) as { error: any };

      if (error) {
        healthStatus.checks.database.status = 'error';
        healthStatus.checks.database.error = error.message;
        healthStatus.status = 'unhealthy';
        logger.warn('Health check: Database connectivity issue', { error: error.message });
      } else {
        healthStatus.checks.database.status = 'ok';
      }
    } catch (dbError) {
      healthStatus.checks.database.status = 'error';
      healthStatus.checks.database.error =
        dbError instanceof Error ? dbError.message : 'Unknown database error';
      healthStatus.status = 'unhealthy';
      logger.warn('Health check: Database check failed', { 
        error: dbError instanceof Error 
          ? { name: dbError.name, message: dbError.message, stack: dbError.stack }
          : { name: 'UnknownError', message: String(dbError) }
      });
    }

    const duration = Date.now() - startTime;
    const statusCode = healthStatus.status === 'healthy' ? 200 : 503;

    logger.info('Health check completed', {
      status: healthStatus.status,
      duration,
      checks: healthStatus.checks,
    });

    return NextResponse.json(healthStatus, { status: statusCode });
  } catch (error) {
    const duration = Date.now() - startTime;
    healthStatus.status = 'unhealthy';
    
    logger.error('Health check failed', error, { duration });

    return NextResponse.json(
      {
        ...healthStatus,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 503 }
    );
  }
}

