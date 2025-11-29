'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { logError } from '@/lib/errors/error-logger';
import { MinimalErrorFallback } from './MinimalErrorFallback';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  section: string;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  onReset?: () => void;
  maxErrorCount?: number;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorCount: number;
  lastErrorTime: number | null;
  fallbackError: boolean;
}

/**
 * Specialized error boundary for specific sections (e.g., wallet operations, NFT operations)
 * 
 * Use this for wrapping critical but isolated sections that shouldn't crash the entire page.
 * 
 * Enhanced with:
 * - Error loop protection
 * - Safe setState wrapping
 * - Fallback error handling
 * - Rate limiting
 * 
 * @example
 * <SectionErrorBoundary section="wallet-operations">
 *   <WalletConnection />
 * </SectionErrorBoundary>
 */
export class SectionErrorBoundary extends Component<Props, State> {
  private readonly MAX_ERROR_COUNT: number;
  private readonly ERROR_RATE_LIMIT_MS = 1000; // 1 second between errors

  constructor(props: Props) {
    super(props);
    this.MAX_ERROR_COUNT = props.maxErrorCount ?? 5; // Lower default for sections
    
    this.state = {
      hasError: false,
      error: null,
      errorCount: 0,
      lastErrorTime: null,
      fallbackError: false,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    try {
      return {
        hasError: true,
        error,
      };
    } catch (fallbackError) {
      console.error('Error in getDerivedStateFromError:', fallbackError);
      return {
        hasError: true,
        error: new Error('Critical section error boundary failure'),
      };
    }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    const now = Date.now();
    const { errorCount, lastErrorTime } = this.state;

    // Rate limiting
    if (lastErrorTime && now - lastErrorTime < this.ERROR_RATE_LIMIT_MS) {
      return;
    }

    // Error loop protection
    if (errorCount >= this.MAX_ERROR_COUNT) {
      console.error(`Section "${this.props.section}" reached max error count. Preventing further error handling.`);
      return;
    }

    try {
      // Log error with section context
      try {
        logError(error, {
          section: this.props.section,
          componentStack: errorInfo.componentStack ?? undefined,
          errorBoundary: true,
          errorCount: errorCount + 1,
        });
      } catch (logError) {
        console.error('Failed to log error:', logError);
        console.error('Original error:', error);
      }

      // Call custom error handler if provided
      if (this.props.onError) {
        try {
          this.props.onError(error, errorInfo);
        } catch (handlerError) {
          console.error('Error in custom error handler:', handlerError);
        }
      }

      // Update state safely
      this.safeSetState({
        error,
        errorCount: errorCount + 1,
        lastErrorTime: now,
      });
    } catch (setStateError) {
      console.error('Critical: setState failed in section error boundary:', setStateError);
      try {
        this.safeSetState({
          hasError: true,
          error: new Error('Critical section error boundary state failure'),
          errorCount: this.MAX_ERROR_COUNT,
        });
      } catch {
        console.error('Complete section error boundary failure');
      }
    }
  }

  /**
   * Safely wraps setState to prevent errors from crashing the boundary
   */
  private safeSetState(updates: Partial<State>) {
    try {
      this.setState(updates as State);
    } catch (setStateError) {
      console.error('setState failed in section error boundary:', setStateError);
    }
  }

  resetErrorBoundary = () => {
    const { errorCount } = this.state;

    // Prevent reset if we've hit max error count
    if (errorCount >= this.MAX_ERROR_COUNT) {
      console.warn(`Cannot reset section "${this.props.section}": max error count reached`);
      return;
    }

    this.safeSetState({
      hasError: false,
      error: null,
      fallbackError: false,
      errorCount: 0,
      lastErrorTime: null,
    });

    // Call reset handler safely
    if (this.props.onReset) {
      try {
        this.props.onReset();
      } catch (resetError) {
        console.error('Error in onReset handler:', resetError);
      }
    }
  };

  render() {
    const { hasError, error, fallbackError, errorCount } = this.state;

    // If we've hit max errors, show minimal fallback
    if (hasError && errorCount >= this.MAX_ERROR_COUNT) {
      return (
        <MinimalErrorFallback
          message={`The "${this.props.section}" section encountered too many errors. Please refresh the page.`}
        />
      );
    }

    if (hasError && error) {
      // If fallback render failed, use minimal fallback
      if (fallbackError) {
        return (
          <MinimalErrorFallback
            message={`An error occurred in the "${this.props.section}" section. Please refresh the page.`}
          />
        );
      }

      try {
        // Use custom fallback if provided
        if (this.props.fallback) {
          return this.props.fallback;
        }

        // Default section error UI (wrapped in try-catch)
        try {
          return (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <svg
                  className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-medium text-red-400 mb-1">
                    Error in {this.props.section}
                  </h3>
                  <p className="text-sm text-red-300/80 mb-3">
                    {process.env.NODE_ENV === 'production'
                      ? 'An error occurred in this section. Please try refreshing.'
                      : error.message}
                  </p>
                  <button
                    onClick={this.resetErrorBoundary}
                    className="text-xs px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-300 rounded-lg transition-colors border border-red-500/30"
                  >
                    Try Again
                  </button>
                </div>
              </div>
            </div>
          );
        } catch (renderError) {
          // If default UI fails, mark fallback error and use minimal
          console.error('Section error UI render failed:', renderError);
          this.safeSetState({ fallbackError: true });
          return (
            <MinimalErrorFallback
              message={`An error occurred in the "${this.props.section}" section. Please refresh the page.`}
            />
          );
        }
      } catch (fallbackError) {
        // If custom fallback fails
        console.error('Custom fallback render failed:', fallbackError);
        this.safeSetState({ fallbackError: true });
        return (
          <MinimalErrorFallback
            message={`An error occurred in the "${this.props.section}" section. Please refresh the page.`}
          />
        );
      }
    }

    // Normal render
    try {
      return this.props.children;
    } catch (renderError) {
      console.error('Unexpected render error in section:', renderError);
      this.safeSetState({
        hasError: true,
        error: renderError instanceof Error ? renderError : new Error(String(renderError)),
      });
      return (
        <MinimalErrorFallback
          message={`An error occurred while rendering the "${this.props.section}" section. Please refresh the page.`}
        />
      );
    }
  }
}

