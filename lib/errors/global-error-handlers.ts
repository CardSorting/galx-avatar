/**
 * Global error handlers for catching errors that error boundaries cannot catch
 * 
 * Error boundaries only catch errors in:
 * - Render methods
 * - Lifecycle methods
 * - Constructors of the whole tree below them
 * 
 * They do NOT catch errors in:
 * - Event handlers
 * - Asynchronous code (setTimeout, promises, etc.)
 * - Errors thrown in the error boundary itself
 * - Errors during server-side rendering
 * 
 * This module provides handlers for those cases.
 */

import { logError } from './error-logger';
import { isChunkLoadError, recoverFromChunkLoadError } from './chunk-load-error-recovery';

let isInitialized = false;

/**
 * Initialize global error handlers
 * Should be called once when the app starts (e.g., in Providers.tsx)
 */
export function initializeGlobalErrorHandlers(): void {
  if (isInitialized) {
    console.warn('Global error handlers already initialized');
    return;
  }

  if (typeof window === 'undefined') {
    // Server-side: don't set up handlers
    return;
  }

  isInitialized = true;

  // Handle unhandled promise rejections
  window.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
    const reason = event.reason;
    
    // Check for chunk loading errors first and attempt recovery
    if (isChunkLoadError(reason)) {
      const errorMessage = reason instanceof Error ? reason.message : String(reason);
      logError(new Error(`Chunk loading error: ${errorMessage}`), {
        type: 'chunkLoadError',
        async: true,
      });
      
      if (recoverFromChunkLoadError(reason)) {
        event.preventDefault();
        return;
      }
    }
    
    const error = reason instanceof Error 
      ? reason 
      : new Error(String(reason));
    
    logError(error, {
      type: 'unhandledRejection',
      async: true,
    });

    // Prevent default browser console error (we've handled it)
    event.preventDefault();
  });

  // Handle uncaught errors (fallback for errors not caught by error boundaries)
  window.addEventListener('error', (event: ErrorEvent) => {
    const error = event.error || event.message;
    
    // Check for chunk loading errors first and attempt recovery
    if (isChunkLoadError(error)) {
      const errorMessage = event.message || String(error);
      logError(new Error(`Webpack/chunk loading error: ${errorMessage}`), {
        type: 'webpackError',
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
      });
      
      if (recoverFromChunkLoadError(error)) {
        event.preventDefault();
        return;
      }
    }
    
    const errorObj = event.error instanceof Error
      ? event.error
      : new Error(event.message || 'Unknown error');

    logError(errorObj, {
      type: 'uncaughtError',
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
    });

    // Don't prevent default - let browser handle it too
  });

  // Handle resource loading errors (images, scripts, etc.)
  window.addEventListener('error', (event: ErrorEvent) => {
    // Check if it's a resource loading error
    if (event.target && event.target !== window) {
      const target = event.target as HTMLElement;
      logError(new Error(`Resource loading error: ${target.tagName} ${target.getAttribute('src') || target.getAttribute('href') || ''}`), {
        type: 'resourceError',
        tagName: target.tagName,
        src: target.getAttribute('src') || undefined,
        href: target.getAttribute('href') || undefined,
      });
    }
  }, true); // Use capture phase to catch resource errors

  console.log('✅ Global error handlers initialized');
}

/**
 * Wraps an async function to catch and log errors
 * 
 * @example
 * const safeAsyncFunction = withAsyncErrorHandling(async () => {
 *   await someAsyncOperation();
 * });
 */
export function withAsyncErrorHandling<T extends (...args: any[]) => Promise<any>>(
  fn: T,
  context?: { [key: string]: unknown }
): T {
  return (async (...args: Parameters<T>) => {
    try {
      return await fn(...args);
    } catch (error) {
      logError(error, {
        type: 'asyncFunction',
        ...context,
      });
      throw error; // Re-throw so caller can handle if needed
    }
  }) as T;
}

/**
 * Wraps an event handler to catch and log errors
 * 
 * @example
 * <button onClick={withEventHandlerErrorHandling((e) => {
 *   // handler code
 * })}>
 */
export function withEventHandlerErrorHandling<T extends (...args: any[]) => any>(
  handler: T,
  context?: { [key: string]: unknown }
): T {
  return ((...args: Parameters<T>) => {
    try {
      return handler(...args);
    } catch (error) {
      logError(error, {
        type: 'eventHandler',
        ...context,
      });
      // Don't re-throw - prevent error from propagating
    }
  }) as T;
}

/**
 * Wraps a setTimeout callback to catch and log errors
 */
export function safeSetTimeout(
  callback: () => void,
  delay: number,
  context?: { [key: string]: unknown }
): number {
  return window.setTimeout(() => {
    try {
      callback();
    } catch (error) {
      logError(error, {
        type: 'setTimeout',
        ...context,
      });
    }
  }, delay);
}

/**
 * Wraps a setInterval callback to catch and log errors
 */
export function safeSetInterval(
  callback: () => void,
  delay: number,
  context?: { [key: string]: unknown }
): number {
  return window.setInterval(() => {
    try {
      callback();
    } catch (error) {
      logError(error, {
        type: 'setInterval',
        ...context,
      });
    }
  }, delay);
}

