/**
 * Environment Variable Validation
 * 
 * Validates that all required environment variables are present at startup.
 * Fails fast with clear error messages if any are missing.
 */

const requiredEnvVars = {
  // Public variables (required for client-side)
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  
  // Server-only secrets (required for API operations)
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  STRIPE_SECRET_KEY: process.env.STRIPE_SECRET_KEY,
  STRIPE_WEBHOOK_SECRET: process.env.STRIPE_WEBHOOK_SECRET,
};

const optionalEnvVars = {
  // Optional but recommended
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
  NEXT_PUBLIC_SOLANA_NETWORK: process.env.NEXT_PUBLIC_SOLANA_NETWORK,
  STRIPE_PRO_PRICE_ID: process.env.STRIPE_PRO_PRICE_ID,
  STRIPE_STUDIO_PRICE_ID: process.env.STRIPE_STUDIO_PRICE_ID,
};

/**
 * Validates that all required environment variables are present
 * Throws an error with clear message if any are missing
 */
export function validateEnvironmentVariables(): void {
  const missing: string[] = [];
  
  for (const [key, value] of Object.entries(requiredEnvVars)) {
    if (!value || value.trim() === '') {
      missing.push(key);
    }
  }
  
  if (missing.length > 0) {
    const errorMessage = [
      'Missing required environment variables:',
      ...missing.map(key => `  - ${key}`),
      '',
      'Please set these variables in your Cloud Run service configuration or Secret Manager.',
      'For Cloud Run:',
      '  1. Go to Cloud Run service settings',
      '  2. Add environment variables or secrets',
      '  3. Redeploy the service',
    ].join('\n');
    
    throw new Error(errorMessage);
  }
}

/**
 * Validates optional environment variables and logs warnings if missing
 */
export function validateOptionalEnvironmentVariables(): void {
  const missing: string[] = [];
  
  for (const [key, value] of Object.entries(optionalEnvVars)) {
    if (!value || value.trim() === '') {
      missing.push(key);
    }
  }
  
  if (missing.length > 0) {
    console.warn(
      `[Env Validation] Missing optional environment variables: ${missing.join(', ')}\n` +
      'These are recommended but not required. Some features may not work correctly.'
    );
  }
}

/**
 * Validates environment variables and returns validation result
 * Useful for health checks or non-fatal validation
 */
export function checkEnvironmentVariables(): {
  valid: boolean;
  missing: string[];
  warnings: string[];
} {
  const missing: string[] = [];
  const warnings: string[] = [];
  
  for (const [key, value] of Object.entries(requiredEnvVars)) {
    if (!value || value.trim() === '') {
      missing.push(key);
    }
  }
  
  for (const [key, value] of Object.entries(optionalEnvVars)) {
    if (!value || value.trim() === '') {
      warnings.push(key);
    }
  }
  
  return {
    valid: missing.length === 0,
    missing,
    warnings,
  };
}

