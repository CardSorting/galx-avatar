'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { logError } from '@/lib/errors/error-logger';
import { ErrorFallback } from './ErrorFallback';
import { MinimalErrorFallback } from './MinimalErrorFallback';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  resetKeys?: Array<string | number>;
  resetOnPropsChange?: boolean;
  maxErrorCount?: number;
  resetDelay?: number;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  errorCount: number;
  lastErrorTime: number | null;
  fallbackError: boolean;
}

/**
 * Global Error Boundary Component
 * 
 * Catches JavaScript errors in child components, logs them, and displays
 * a fallback UI instead of crashing the entire app.
 * 
 * Enhanced with:
 * - Error loop protection (prevents infinite error cycles)
 * - Safe setState wrapping (prevents setState errors from crashing)
 * - Fallback error handling (if ErrorFallback itself fails)
 * - Rate limiting (prevents error spam)
 * - SSR safety checks
 * 
 * @example
 * <ErrorBoundary>
 *   <MyComponent />
 * </ErrorBoundary>
 */
export class ErrorBoundary extends Component<Props, State> {
  private resetTimeoutId: number | null = null;
  private readonly MAX_ERROR_COUNT: number;
  private readonly RESET_DELAY: number;
  private readonly ERROR_RATE_LIMIT_MS = 1000; // 1 second between errors
  private readonly MAX_RESET_ATTEMPTS = 5;

  constructor(props: Props) {
    super(props);
    this.MAX_ERROR_COUNT = props.maxErrorCount ?? 10;
    this.RESET_DELAY = props.resetDelay ?? 100;
    
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorCount: 0,
      lastErrorTime: null,
      fallbackError: false,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    // Update state so the next render will show the fallback UI
    // This method should never throw - it's called during render
    try {
      return {
        hasError: true,
        error,
      };
    } catch (fallbackError) {
      // If even getDerivedStateFromError fails, return minimal state
      console.error('Error in getDerivedStateFromError:', fallbackError);
      return {
        hasError: true,
        error: new Error('Critical error boundary failure'),
      };
    }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const now = Date.now();
    const { errorCount, lastErrorTime } = this.state;

    // Rate limiting: prevent error spam
    if (lastErrorTime && now - lastErrorTime < this.ERROR_RATE_LIMIT_MS) {
      // Silently ignore rapid-fire errors to prevent spam
      return;
    }

    // Error loop protection: prevent infinite error cycles
    if (errorCount >= this.MAX_ERROR_COUNT) {
      console.error('Error boundary reached max error count. Preventing further error handling.');
      // Don't update state to prevent render loop
      return;
    }

    try {
      // Log error to error reporting service (wrapped in try-catch)
      try {
        logError(error, {
          componentStack: errorInfo.componentStack ?? undefined,
          errorBoundary: true,
          errorCount: errorCount + 1,
        });
      } catch (logError) {
        // If logging fails, at least log to console
        console.error('Failed to log error:', logError);
        console.error('Original error:', error);
      }

      // Call custom error handler if provided (wrapped in try-catch)
      if (this.props.onError) {
        try {
          this.props.onError(error, errorInfo);
        } catch (handlerError) {
          console.error('Error in custom error handler:', handlerError);
        }
      }

      // Update state with error info (safely)
      this.safeSetState({
        error,
        errorInfo,
        errorCount: errorCount + 1,
        lastErrorTime: now,
      });
    } catch (setStateError) {
      // If setState fails, we're in a critical state
      console.error('Critical: setState failed in error boundary:', setStateError);
      // Try to set minimal error state
      try {
        this.safeSetState({
          hasError: true,
          error: new Error('Critical error boundary state failure'),
          errorCount: this.MAX_ERROR_COUNT, // Prevent further attempts
        });
      } catch {
        // Last resort: log and hope parent boundary catches it
        console.error('Complete error boundary failure');
      }
    }
  }

  componentDidUpdate(prevProps: Props) {
    const { resetKeys, resetOnPropsChange } = this.props;
    const { hasError, errorCount } = this.state;

    // Don't reset if we've hit max error count (prevent infinite loops)
    if (errorCount >= this.MAX_ERROR_COUNT) {
      return;
    }

    try {
      // Reset error boundary if resetKeys change
      if (hasError && resetKeys) {
        const hasResetKeyChanged = resetKeys.some(
          (key, index) => key !== prevProps.resetKeys?.[index]
        );

        if (hasResetKeyChanged) {
          this.resetErrorBoundary();
        }
      }

      // Reset error boundary if props change and resetOnPropsChange is enabled
      if (hasError && resetOnPropsChange) {
        const hasPropsChanged = Object.keys(this.props).some(
          (key) => key !== 'children' && this.props[key as keyof Props] !== prevProps[key as keyof Props]
        );

        if (hasPropsChanged) {
          this.resetErrorBoundary();
        }
      }
    } catch (updateError) {
      // If componentDidUpdate throws, log but don't crash
      console.error('Error in componentDidUpdate:', updateError);
    }
  }

  componentWillUnmount() {
    if (this.resetTimeoutId) {
      clearTimeout(this.resetTimeoutId);
      this.resetTimeoutId = null;
    }
  }

  /**
   * Safely wraps setState to prevent errors from crashing the boundary
   */
  private safeSetState(updates: Partial<State>) {
    try {
      this.setState(updates as State);
    } catch (setStateError) {
      console.error('setState failed in error boundary:', setStateError);
      // If setState fails, we can't recover - log and hope parent catches it
    }
  }

  resetErrorBoundary = () => {
    const { errorCount } = this.state;

    // Prevent reset if we've hit max error count
    if (errorCount >= this.MAX_ERROR_COUNT) {
      console.warn('Cannot reset error boundary: max error count reached');
      return;
    }

    // Clear any pending reset
    if (this.resetTimeoutId) {
      clearTimeout(this.resetTimeoutId);
      this.resetTimeoutId = null;
    }

    // SSR safety check
    if (typeof window === 'undefined') {
      // On server, reset immediately
      this.safeSetState({
        hasError: false,
        error: null,
        errorInfo: null,
        fallbackError: false,
        // Don't reset errorCount to track persistent issues
      });
      return;
    }

    // On client, use timeout to prevent rapid resets
    this.resetTimeoutId = window.setTimeout(() => {
      this.resetTimeoutId = null;
      this.safeSetState({
        hasError: false,
        error: null,
        errorInfo: null,
        fallbackError: false,
        // Reset errorCount after successful recovery
        errorCount: 0,
        lastErrorTime: null,
      });
    }, this.RESET_DELAY);
  };

  render() {
    const { hasError, error, fallbackError, errorCount } = this.state;

    // If we've hit max errors, show minimal fallback
    if (hasError && errorCount >= this.MAX_ERROR_COUNT) {
      return (
        <MinimalErrorFallback
          message="The application encountered too many errors. Please refresh the page."
        />
      );
    }

    if (hasError && error) {
      // If ErrorFallback itself failed, use minimal fallback
      if (fallbackError) {
        return (
          <MinimalErrorFallback
            message="A critical error occurred. Please refresh the page."
          />
        );
      }

      try {
        // Use custom fallback if provided
        if (this.props.fallback) {
          return this.props.fallback;
        }

        // Try to render ErrorFallback, catch if it fails
        return (
          <ErrorFallback
            error={error}
            resetErrorBoundary={this.resetErrorBoundary}
            errorInfo={this.state.errorInfo}
          />
        );
      } catch (fallbackRenderError) {
        // If ErrorFallback throws, mark fallback error and use minimal fallback
        console.error('ErrorFallback render failed:', fallbackRenderError);
        this.safeSetState({ fallbackError: true });
        return (
          <MinimalErrorFallback
            message="An error occurred displaying the error message. Please refresh the page."
          />
        );
      }
    }

    // Normal render - wrap children in try-catch for extra safety
    try {
      return this.props.children;
    } catch (renderError) {
      // If children render throws (shouldn't happen, but safety first)
      console.error('Unexpected render error:', renderError);
      this.safeSetState({
        hasError: true,
        error: renderError instanceof Error ? renderError : new Error(String(renderError)),
      });
      return (
        <MinimalErrorFallback
          message="An error occurred while rendering. Please refresh the page."
        />
      );
    }
  }
}

/**
 * Higher-order component to wrap components with an error boundary
 */
export function withErrorBoundary<P extends object>(
  Component: React.ComponentType<P>,
  errorBoundaryProps?: Omit<Props, 'children'>
) {
  const WrappedComponent = (props: P) => (
    <ErrorBoundary {...errorBoundaryProps}>
      <Component {...props} />
    </ErrorBoundary>
  );

  WrappedComponent.displayName = `withErrorBoundary(${Component.displayName || Component.name || 'Component'})`;

  return WrappedComponent;
}

