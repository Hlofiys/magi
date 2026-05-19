import { useState, useEffect, useMemo } from 'react';
import type { Magi, MagiResponse, MagiState } from '@/types';
import styles from '@/styles/crt.module.css';
import magiStyles from './magi.module.css';

interface MagiBlockProps {
  magi: Magi;
  response?: MagiResponse;
  state: MagiState;
  onClick?: () => void;
}

/**
 * A single MAGI core block.
 *
 * States:
 * - IDLE    – default blue border, awaiting deliberation
 * - THINKING – animated grid of randomly blinking sub-blocks
 * - RESULT   – verdict-coloured border/glow + click hint
 * - REVEALED – expanded view showing explanation text
 * - ERROR    – red border with error message
 */
export default function MagiBlock({ magi, response, state, onClick }: MagiBlockProps) {
  const [revealed, setRevealed] = useState(false);

  // Reset revealed state when leaving RESULT
  useEffect(() => {
    if (state !== 'RESULT') {
      setRevealed(false);
    }
  }, [state]);

  // When externally set to REVEALED, ensure we reveal
  useEffect(() => {
    if (state === 'REVEALED') {
      setRevealed(true);
    }
  }, [state]);

  // Random blink delays for the thinking animation sub-blocks (25 cells = 5x5)
  const blinkDelays = useMemo(
    () => Array.from({ length: 25 }, () => Math.random() * 2.5),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state],
  );

  // ── Click handler ───────────────────────────────────────────────────────
  function handleClick() {
    // Only toggle when in a result state
    if (state === 'RESULT') {
      setRevealed((r) => !r);
      onClick?.();
    } else if (state === 'REVEALED') {
      setRevealed(false);
      onClick?.();
    }
  }

  // ── Verdict-derived styles for RESULT / REVEALED states ─────────────────

  const verdictStyle = useMemo(() => {
    if (!response) return null;

    switch (response.verdict) {
      case 'YES':
        return {
          borderColor: 'border-phosphor-green',
          glow: 'shadow-[0_0_12px_#00FF41,0_0_25px_#00FF41]',
          textColour: 'text-phosphor-green',
          textGlow: styles.glowGreen,
          badge: 'text-phosphor-green border-phosphor-green',
        } as const;
      case 'NO':
        return {
          borderColor: 'border-crt-red',
          glow: 'shadow-[0_0_12px_#FF3030,0_0_25px_#FF3030]',
          textColour: 'text-crt-red',
          textGlow: styles.glowRed,
          badge: 'text-crt-red border-crt-red',
        } as const;
      case 'ABSTAIN':
        return {
          borderColor: 'border-amber',
          glow: 'shadow-[0_0_12px_#FFDD00,0_0_25px_#FFDD00]',
          textColour: 'text-amber',
          textGlow: styles.glowAmber,
          badge: 'text-amber border-amber',
        } as const;
      default:
        return null;
    }
  }, [response]);

  const isClickable = state === 'RESULT' || state === 'REVEALED';

  // ── State-specific border / container classes ───────────────────────────

  const containerClasses = useMemo(() => {
    const base = 'relative bg-navy-black rounded-lg p-4 font-mono transition-none';

    switch (state) {
      case 'IDLE':
        return `${base} border border-phosphor-blue/50`;
      case 'THINKING':
        return `${base} border border-phosphor-blue`;
      case 'RESULT':
      case 'REVEALED':
        if (verdictStyle) {
          return `${base} border ${verdictStyle.borderColor} ${verdictStyle.glow}`;
        }
        // Fallback if no verdict style (e.g. missing response)
        return `${base} border border-phosphor-blue/50`;
      case 'ERROR':
        return `${base} border border-crt-red shadow-[0_0_10px_#FF3030,0_0_20px_#FF3030]`;
      default:
        return base;
    }
  }, [state, verdictStyle]);

  // ── Status badge text ───────────────────────────────────────────────────

  const badgeContent = useMemo(() => {
    switch (state) {
      case 'IDLE':
        return (
          <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded
                           text-phosphor-blue/60 border border-phosphor-blue/30">
            IDLE
          </span>
        );
      case 'THINKING':
        return (
          <span className={`${styles.blink} text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded
                           text-phosphor-blue border border-phosphor-blue`}>
            THINKING
          </span>
        );
      case 'RESULT':
      case 'REVEALED':
        if (verdictStyle) {
          return (
            <span className={`text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded
                             border ${verdictStyle.badge}`}>
              {response?.verdict ?? 'UNKNOWN'}
            </span>
          );
        }
        return null;
      case 'ERROR':
        return (
          <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded
                           text-crt-red border border-crt-red">
            ERROR
          </span>
        );
      default:
        return null;
    }
  }, [state, verdictStyle, response, styles.blink]);

  // ── Render ──────────────────────────────────────────────────────────────

  return (
    <div
      onClick={isClickable ? handleClick : undefined}
      className={`${containerClasses} ${isClickable ? 'cursor-pointer' : ''}`}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <h3 className={`${styles.glowBlue} text-sm font-bold uppercase tracking-wider`}>
          {magi.name}
        </h3>
        {badgeContent}
      </div>

      {/* ── Thinking animation: 5×5 grid of blinking sub-blocks ──────── */}
      {state === 'THINKING' && (
        <div className="grid grid-cols-5 gap-1.5 my-3">
          {blinkDelays.map((delay, i) => (
            <div
              key={i}
              className="aspect-square rounded-sm"
              style={{
                backgroundColor: 'rgba(0, 170, 255, 0.15)',
                animation: `subBlockBlink 1.5s steps(2, end) ${delay}s infinite`,
              }}
            />
          ))}
        </div>
      )}

      {/* ── RESULT / REVEALED content ────────────────────────────────── */}
      {(state === 'RESULT' || state === 'REVEALED') && response && (
        <div>
          <div className={`text-lg font-bold mb-1 ${verdictStyle?.textGlow ?? ''} ${verdictStyle?.textColour ?? ''}`}>
            {response.verdict}
          </div>

          {/* Explanation – only shown when revealed */}
          {revealed && response.explanation && (
            <div className="mt-2 pt-2 border-t border-phosphor-blue/20">
              <p className="text-phosphor-green/90 text-xs leading-relaxed">
                {response.explanation}
              </p>
            </div>
          )}

          {/* Click hint – only when not revealed */}
          {!revealed && (
            <p className="text-phosphor-blue/40 text-[10px] mt-1">
              [ click to reveal reasoning ]
            </p>
          )}
        </div>
      )}

      {/* ── ERROR content ────────────────────────────────────────────── */}
      {state === 'ERROR' && response && (
        <div>
          <div className="text-crt-red text-sm font-bold">ERROR</div>
          {response.explanation && (
            <p className="text-crt-red/70 text-xs mt-1 leading-relaxed">
              {response.explanation}
            </p>
          )}
        </div>
      )}

      {/* ── ABSTAIN scanning line overlay ────────────────────────────── */}
      {state === 'RESULT' && response?.verdict === 'ABSTAIN' && !revealed && (
        <div className="absolute inset-0 overflow-hidden rounded-lg pointer-events-none">
          <div className={`absolute left-0 right-0 h-[3px] ${magiStyles.scanBar}`}
               style={{
                 background: 'linear-gradient(90deg, transparent, #FFDD00, transparent)',
                 filter: 'blur(2px)',
                 top: 0,
               }} />
        </div>
      )}
    </div>
  );
}
