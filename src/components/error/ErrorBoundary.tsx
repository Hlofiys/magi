/**
 * ErrorBoundary — Evangelion MAGI System
 *
 * React class component error boundary that catches rendering errors in
 * child components and displays an Evangelion-styled error screen (red text
 * on black, monospace) with a reset option.
 */

import { Component } from 'react';
import type { ReactNode, ErrorInfo } from 'react';
import styles from '@/styles/crt.module.css';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    // Log details for debugging — in production this would go to an
    // external error reporting service.
    console.error('[MAGI ErrorBoundary] Uncaught error:', error, errorInfo);
  }

  handleReset = (): void => {
    this.setState({ hasError: false, error: null });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      const { error } = this.state;

      return (
        <div
          className="fixed inset-0 z-[10000] flex flex-col items-center justify-center
                     bg-navy-black font-mono"
          role="alert"
        >
          {/* Error heading */}
          <div className="max-w-xl px-6 text-center">
            <h1 className={`${styles.glowRed} text-3xl font-bold uppercase tracking-widest text-crt-red`}>
              SYSTEM ERROR
            </h1>

            <div className={`${styles.crtBorder} mt-6 p-6 border border-crt-red/50`}>
              {/* Error icon */}
              <div className="mb-4 flex justify-center">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="48"
                  height="48"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#FF3030"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={styles.glowRed}
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
              </div>

              {/* Error message */}
              <p className="text-crt-red/80 text-sm leading-relaxed mb-4">
                {error?.message || 'An unexpected error occurred in the MAGI system.'}
              </p>

              {/* Error detail (collapsed) */}
              {error && process.env.NODE_ENV === 'development' && (
                <details className="text-left mt-4">
                  <summary className="text-crt-red/60 text-[10px] uppercase tracking-wider cursor-pointer">
                    Error Details
                  </summary>
                  <pre className="mt-2 p-3 bg-black/50 rounded text-crt-red/60 text-[10px] overflow-x-auto whitespace-pre-wrap">
                    {error.stack || error.message}
                  </pre>
                </details>
              )}

              {/* Reset button */}
              <button
                onClick={this.handleReset}
                className={`${styles.glowBlue} mt-6 px-6 py-2 text-sm font-mono border
                           border-phosphor-blue/50 text-phosphor-blue
                           hover:bg-phosphor-blue/10 transition-colors rounded`}
              >
                [ Reinitialize System ]
              </button>
            </div>

            {/* Footer */}
            <p className="mt-6 text-phosphor-blue/30 text-[10px] uppercase tracking-[0.2em]">
              MAGI System — Error Recovery Mode
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
