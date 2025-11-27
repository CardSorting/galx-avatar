// This file configures the initialization of Sentry on the client.
// The config you add here will be used whenever a users loads a page in their browser.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  // Adjust this value in production, or use tracesSampler for greater control
  tracesSampleRate: 0.1, // 10% of transactions

  // Setting this option to true will print useful information to the console while you're setting up Sentry.
  debug: false,

  replaysOnErrorSampleRate: 1.0, // If sampling entire sessions, change the sample rate to 1.0 to capture 100% of sessions where an error occurs

  // If the entire session should be sampled, use the following line. Make sure to set this value to 100% in production.
  replaysSessionSampleRate: 0.1, // 10% of sessions

  // You can remove this option if you're not planning to use the Sentry Session Replay feature:
  integrations: [
    Sentry.replayIntegration({
      // Additional Replay configuration goes in here, for example:
      maskAllText: true,
      blockAllMedia: true,
    }),
  ],

  // Ignore expected errors
  ignoreErrors: [
    'ResizeObserver loop',
    'Network request failed',
    'Failed to fetch',
    'NetworkError',
    'Load failed',
  ],

  // Filter out non-actionable errors
  beforeSend(event, hint) {
    // Don't send events if DSN is not configured (local development)
    if (!process.env.NEXT_PUBLIC_SENTRY_DSN) {
      return null;
    }
    return event;
  },
});

