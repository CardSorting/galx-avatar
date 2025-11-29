'use client';

import React from 'react';

interface MinimalErrorFallbackProps {
  message?: string;
}

/**
 * Minimal error fallback component
 * 
 * Used when ErrorFallback itself fails or when we need a guaranteed-safe
 * error display that cannot throw errors.
 * 
 * This component has no dependencies and uses only basic HTML/CSS to ensure
 * it never throws an error.
 */
export function MinimalErrorFallback({ 
  message = 'An unexpected error occurred. Please refresh the page.' 
}: MinimalErrorFallbackProps) {
  const handleReload = () => {
    try {
      if (typeof window !== 'undefined') {
        window.location.reload();
      }
    } catch (reloadError) {
      // If reload fails, at least try to navigate
      try {
        if (typeof window !== 'undefined') {
          window.location.href = '/';
        }
      } catch {
        // Last resort: do nothing
      }
    }
  };

  // Use inline styles to avoid any CSS dependencies
  const containerStyle: React.CSSProperties = {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '1rem',
    backgroundColor: '#0f172a',
    color: '#e2e8f0',
    fontFamily: 'system-ui, -apple-system, sans-serif',
  };

  const cardStyle: React.CSSProperties = {
    maxWidth: '28rem',
    width: '100%',
    padding: '2rem',
    backgroundColor: '#1e293b',
    borderRadius: '1rem',
    border: '1px solid rgba(239, 68, 68, 0.3)',
    textAlign: 'center',
  };

  const iconStyle: React.CSSProperties = {
    width: '3rem',
    height: '3rem',
    margin: '0 auto 1.5rem',
    color: '#f87171',
  };

  const titleStyle: React.CSSProperties = {
    fontSize: '1.25rem',
    fontWeight: '600',
    marginBottom: '0.75rem',
    color: '#ffffff',
  };

  const messageStyle: React.CSSProperties = {
    fontSize: '0.875rem',
    marginBottom: '1.5rem',
    color: '#cbd5e1',
    lineHeight: '1.5',
  };

  const buttonStyle: React.CSSProperties = {
    padding: '0.625rem 1.25rem',
    fontSize: '0.875rem',
    fontWeight: '500',
    color: '#ffffff',
    backgroundColor: '#3b82f6',
    border: 'none',
    borderRadius: '0.5rem',
    cursor: 'pointer',
    transition: 'opacity 0.2s',
  };

  return (
    <div style={containerStyle}>
      <div style={cardStyle}>
        <div style={iconStyle}>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h1 style={titleStyle}>Something went wrong</h1>
        <p style={messageStyle}>{message}</p>
        <button
          onClick={handleReload}
          onMouseEnter={(e) => {
            e.currentTarget.style.opacity = '0.9';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.opacity = '1';
          }}
          style={buttonStyle}
        >
          Refresh Page
        </button>
      </div>
    </div>
  );
}

