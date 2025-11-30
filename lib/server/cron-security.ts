/**
 * Cloud Scheduler Security Validation
 * 
 * Validates that cron job requests are coming from Google Cloud Scheduler.
 * Cloud Scheduler adds specific headers that can be verified.
 */

import { NextRequest, NextResponse } from 'next/server';
import { getLogger } from './structured-logger';

/**
 * Validates that a request is from Google Cloud Scheduler
 * 
 * @param request - The incoming request
 * @param expectedJobName - Optional expected job name for additional validation
 * @returns null if valid, or an error response if invalid
 */
export function validateCloudSchedulerRequest(
  request: NextRequest,
  expectedJobName?: string
): NextResponse | null {
  const logger = getLogger();
  
  // Cloud Scheduler adds this header
  const schedulerHeader = request.headers.get('X-CloudScheduler');
  
  if (!schedulerHeader || schedulerHeader !== 'true') {
    logger.warn('Cron job request rejected: Missing or invalid X-CloudScheduler header', {
      path: request.nextUrl.pathname,
      headers: Object.fromEntries(request.headers.entries()),
    });
    
    return NextResponse.json(
      { 
        error: 'Unauthorized',
        message: 'This endpoint is only accessible from Google Cloud Scheduler',
      },
      { status: 403 }
    );
  }
  
  // Optional: Verify job name if provided
  if (expectedJobName) {
    const jobName = request.headers.get('X-CloudScheduler-JobName');
    
    if (!jobName || jobName !== expectedJobName) {
      logger.warn('Cron job request rejected: Invalid job name', {
        path: request.nextUrl.pathname,
        expectedJobName,
        receivedJobName: jobName,
      });
      
      return NextResponse.json(
        { 
          error: 'Unauthorized',
          message: `Invalid job name. Expected: ${expectedJobName}`,
        },
        { status: 403 }
      );
    }
  }
  
  // Additional security: Verify request method (cron jobs typically use GET)
  // Cloud Scheduler can be configured to use GET or POST
  const method = request.method;
  if (method !== 'GET' && method !== 'POST') {
    logger.warn('Cron job request rejected: Invalid method', {
      path: request.nextUrl.pathname,
      method,
    });
    
    return NextResponse.json(
      { 
        error: 'Method not allowed',
        message: 'Cron jobs must use GET or POST method',
      },
      { status: 405 }
    );
  }
  
  return null;
}

/**
 * Gets Cloud Scheduler job information from request headers
 */
export function getCloudSchedulerInfo(request: NextRequest): {
  jobName: string | null;
  projectId: string | null;
  location: string | null;
  scheduleTime: string | null;
} {
  return {
    jobName: request.headers.get('X-CloudScheduler-JobName'),
    projectId: request.headers.get('X-CloudScheduler-ProjectId'),
    location: request.headers.get('X-CloudScheduler-Location'),
    scheduleTime: request.headers.get('X-CloudScheduler-ScheduleTime'),
  };
}

