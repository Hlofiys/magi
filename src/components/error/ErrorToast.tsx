/**
 * ErrorToast — Evangelion MAGI System
 *
 * Displays transient error messages from the appStore (via `error` state)
 * styled in the red CRT aesthetic.  Auto-dismisses after 6 seconds or
 * immediately on click.
 */

import { useEffect, useState, useCallback } from 'react';
import { useAppStore } from '@/stores/appStore';
import styles from '@/styles/crt.module.css';

const AUTO_DISMISS_MS = 6000;

export default function ErrorToast() {
  const error = useAppStore((s) => s.error);
  const setError = useAppStore((s) => s.setError);
  const [visible, setVisible] = useState(false);
  const [dismissing, setDismissing] = useState(false);

  // ── Show / dismiss logic ──────────────────────────────────────────────
  useEffect(() => {
    if (error) {
      setVisible(true);
      setDismissing(false);

      const timer = setTimeout(() => {
        handleDismiss();
      }, AUTO_DISMISS_MS);

      return () => clearTimeout(timer);
    } else {
      setVisible(false);
      setDismissing(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);

  const handleDismiss = useCallback(() => {
    setDismissing(true);
    // Allow snap-out animation to complete before clearing state
    setTimeout(() => {
      setError(null);
      setVisible(false);
      setDismissing(false);
    }, 120);
  }, [setError]);

  if (!visible && !error) return null;

  return (
    <div
      onClick={handleDismiss}
      className={`
        fixed bottom-6 left-1/2 -translate-x-1/2 z-[9998]
        max-w-lg w-[calc(100%-2rem)] cursor-pointer
        ${dismissing ? styles.snapOut : styles.snapIn}
      `}
      role="alert"
      aria-live="assertive"
    >
      <div
        className={`${styles.crtBorder} border border-crt-red/60 bg-navy-black
                     shadow-[0_0_15px_rgba(255,48,48,0.3)]`}
      >
        <div className="flex items-start gap-3 p-4">
          {/* Error icon — red diamond */}
          <div className="shrink-0 mt-0.5">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="#FF3030"
              stroke="#FF3030"
              strokeWidth="1"
            >
              <polygon points="12,2 22,12 12,22 2,12" />
            </svg>
          </div>

          {/* Error message */}
          <div className="flex-1 min-w-0">
            <p className={`${styles.glowRed} text-crt-red text-xs font-mono font-bold uppercase tracking-wider`}>
              ERROR
            </p>
            <p className="text-crt-red/80 text-xs font-mono mt-1 leading-relaxed break-words">
              {error}
            </p>
          </div>

          {/* Dismiss button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleDismiss();
            }}
            className="shrink-0 text-crt-red/50 hover:text-crt-red transition-colors p-0.5"
            aria-label="Dismiss error"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Blinking cursor indicator */}
        <div className={`${styles.blink} h-[2px] bg-crt-red mx-4 mb-3`} />
      </div>
    </div>
  );
}
