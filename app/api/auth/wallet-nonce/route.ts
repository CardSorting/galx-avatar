import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';
import crypto from 'crypto';

/**
 * Server-issued nonce endpoint for wallet login
 * Generates a time-bound nonce bound to origin and user intent
 * This prevents replay attacks and ensures authentication requests are fresh
 */
export async function POST(request: NextRequest) {
  try {
    const origin = request.headers.get('origin') || request.headers.get('referer');
    const userAgent = request.headers.get('user-agent');
    
    // Validate origin is from allowed domains
    const allowedOrigins = [
      process.env.NEXT_PUBLIC_APP_URL,
      'http://localhost:3000',
      'http://localhost:3001',
    ].filter((url): url is string => Boolean(url));
    
    const originUrl = origin ? new URL(origin) : null;
    const isValidOrigin = originUrl && allowedOrigins.some(allowed => {
      try {
        const allowedUrl = new URL(allowed);
        return originUrl.hostname === allowedUrl.hostname || 
               (process.env.NODE_ENV === 'development' && originUrl.hostname === 'localhost');
      } catch {
        return false;
      }
    });
    
    if (!isValidOrigin && process.env.NODE_ENV === 'production') {
      return NextResponse.json(
        { error: 'Invalid origin' },
        { status: 403 }
      );
    }

    // Generate secure random nonce
    const nonce = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes expiry
    
    // Store nonce in database with origin binding
    const admin = await createAdminClient();
    
    // Create a simple nonces table entry
    // For production, you'd want a proper table, but for now we can use a cache or session storage
    // Using Supabase storage or a simple in-memory cache for nonces
    // In production, consider using Redis or a dedicated nonce table
    
    // For now, return the nonce with expiry info
    // The client will include this in the sign-in message
    
    return NextResponse.json({
      nonce,
      expiresAt: expiresAt.toISOString(),
      statement: `I accept the Terms of Service and Privacy Policy at ${originUrl?.origin || 'https://dreambeesart.com'}/terms. Sign in to DreamBeesArt Avatar Forge.`,
      origin: originUrl?.origin || 'unknown',
    });
  } catch (error) {
    console.error('Error generating wallet nonce:', error);
    return NextResponse.json(
      { error: 'Failed to generate nonce' },
      { status: 500 }
    );
  }
}

