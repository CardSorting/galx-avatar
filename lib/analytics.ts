'use client';

/**
 * Analytics tracking module
 * 
 * Wrapper for analytics providers (PostHog, Mixpanel, etc.)
 * Provides type-safe event tracking across the application.
 * 
 * In development, events are logged to console.
 * In production, events are sent to the configured analytics provider.
 */

// Event types for type safety
export type AnalyticsEvent = 
  // Avatar events
  | 'avatar_created'
  | 'avatar_generation_failed'
  | 'avatar_deleted'
  | 'avatar_shared'
  | 'avatar_downloaded'
  // User events
  | 'user_signed_up'
  | 'user_logged_in'
  | 'user_logged_out'
  | 'profile_updated'
  // Social events
  | 'avatar_liked'
  | 'avatar_unliked'
  | 'user_followed'
  | 'user_unfollowed'
  | 'comment_created'
  // Subscription events
  | 'subscription_started'
  | 'subscription_cancelled'
  | 'upgrade_modal_shown'
  | 'upgrade_button_clicked'
  // Page views
  | 'page_viewed'
  | 'onboarding_started'
  | 'onboarding_completed'
  | 'onboarding_skipped'
  // Search events
  | 'search_performed'
  // Feature usage
  | 'feature_used'
  // Template events
  | 'preset_templates_opened'
  | 'preset_template_selected'
  // Mad-Lib events
  | 'madlib_template_generated'
  | 'madlib_randomized_all'
  | 'madlib_copied'
  | 'madlib_exported'
  | 'madlib_prompt_used';

// Event properties types
interface BaseEventProperties {
  [key: string]: string | number | boolean | undefined | null;
}

interface AvatarCreatedProperties extends BaseEventProperties {
  prompt_length: number;
  generation_time_ms: number;
  is_first: boolean;
  tier?: string;
}

interface SubscriptionProperties extends BaseEventProperties {
  plan: string;
  source: string;
  previous_generations?: number;
}

interface UpgradeModalProperties extends BaseEventProperties {
  reason: string;
  tier?: string;
}

interface SearchProperties extends BaseEventProperties {
  query: string;
  results_count: number;
}

interface PresetTemplateSelectedProperties extends BaseEventProperties {
  template_id: string;
  template_category: string;
  template_title: string;
}

// Union type for all event properties
type EventProperties = 
  | AvatarCreatedProperties
  | SubscriptionProperties
  | UpgradeModalProperties
  | SearchProperties
  | PresetTemplateSelectedProperties
  | BaseEventProperties;

// Check if we're in production
const isProduction = process.env.NODE_ENV === 'production';

// Analytics provider configuration
// Set NEXT_PUBLIC_ANALYTICS_PROVIDER to 'posthog' or 'mixpanel'
const analyticsProvider = process.env.NEXT_PUBLIC_ANALYTICS_PROVIDER || 'console';

/**
 * Initialize analytics provider
 * Call this once in the app root layout
 */
export function initAnalytics(): void {
  if (typeof window === 'undefined') return;
  
  // PostHog initialization example
  if (analyticsProvider === 'posthog' && process.env.NEXT_PUBLIC_POSTHOG_KEY) {
    // Dynamic import to avoid bundling if not used
    import('posthog-js').then((posthog) => {
      posthog.default.init(process.env.NEXT_PUBLIC_POSTHOG_KEY!, {
        api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || 'https://app.posthog.com',
        loaded: (posthog) => {
          if (!isProduction) posthog.debug();
        },
      });
    }).catch(() => {
      console.warn('PostHog failed to load');
    });
  }
}

/**
 * Track an analytics event
 * 
 * @param event - The event name to track
 * @param properties - Optional properties to attach to the event
 * 
 * @example
 * track('avatar_created', { 
 *   prompt_length: 42,
 *   generation_time_ms: 5230,
 *   is_first: true 
 * });
 */
export function track(event: AnalyticsEvent, properties?: EventProperties): void {
  // Don't track on server
  if (typeof window === 'undefined') return;

  const eventData = {
    event,
    properties: {
      ...properties,
      timestamp: new Date().toISOString(),
      url: window.location.href,
      referrer: document.referrer,
    },
  };

  // In development, log to console
  if (!isProduction) {
    console.log('📊 Analytics Event:', eventData);
    return;
  }

  // PostHog
  if (analyticsProvider === 'posthog' && typeof window !== 'undefined') {
    import('posthog-js').then((posthog) => {
      posthog.default.capture(event, properties);
    }).catch(() => {});
  }

  // Mixpanel (example - uncomment if using Mixpanel)
  // if (analyticsProvider === 'mixpanel' && window.mixpanel) {
  //   window.mixpanel.track(event, properties);
  // }

  // Google Analytics 4 (example)
  // if (window.gtag) {
  //   window.gtag('event', event, properties);
  // }
}

/**
 * Identify a user for analytics
 * Call this after authentication
 */
export function identify(userId: string, traits?: Record<string, string | number | boolean>): void {
  if (typeof window === 'undefined') return;

  if (!isProduction) {
    console.log('📊 Analytics Identify:', { userId, traits });
    return;
  }

  // PostHog
  if (analyticsProvider === 'posthog') {
    import('posthog-js').then((posthog) => {
      posthog.default.identify(userId, traits);
    }).catch(() => {});
  }
}

/**
 * Reset analytics identity (call on logout)
 */
export function reset(): void {
  if (typeof window === 'undefined') return;

  if (!isProduction) {
    console.log('📊 Analytics Reset');
    return;
  }

  // PostHog
  if (analyticsProvider === 'posthog') {
    import('posthog-js').then((posthog) => {
      posthog.default.reset();
    }).catch(() => {});
  }
}

/**
 * Track a page view
 * Useful for SPAs where page views aren't automatically tracked
 */
export function trackPageView(path?: string): void {
  track('page_viewed', { 
    path: path || (typeof window !== 'undefined' ? window.location.pathname : ''),
  });
}

// Export a default object for convenience
const analytics = {
  init: initAnalytics,
  track,
  identify,
  reset,
  trackPageView,
};

export default analytics;

