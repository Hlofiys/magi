import type { ConsensusResult } from '@/types';
import styles from '@/styles/crt.module.css';

interface ConsensusPanelProps {
  /** The consensus result to display. When undefined, the panel is hidden. */
  consensusResult?: ConsensusResult | null;
}

/**
 * Consensus result display panel.
 *
 * Shows the final consensus verdict ("YES", "NO", or "NO CONSENSUS") with
 * a matching colour indicator (green / red / amber), and displays the
 * synthesised final answer text.
 */
export default function ConsensusPanel({ consensusResult }: ConsensusPanelProps) {
  if (!consensusResult) return null;

  const { consensus, finalAnswer } = consensusResult;

  // ── Consensus-derived styling ───────────────────────────────────────────

  const meta = (() => {
    switch (consensus) {
      case 'YES':
        return {
          borderColor: 'border-phosphor-green',
          glow: 'shadow-[0_0_20px_#00FF41,0_0_40px_#00FF41]',
          bgGlow: 'bg-phosphor-green/5',
          textColour: 'text-phosphor-green',
          textGlow: styles.glowGreen,
          dotColour: 'bg-phosphor-green',
        } as const;
      case 'NO':
        return {
          borderColor: 'border-crt-red',
          glow: 'shadow-[0_0_20px_#FF3030,0_0_40px_#FF3030]',
          bgGlow: 'bg-crt-red/5',
          textColour: 'text-crt-red',
          textGlow: styles.glowRed,
          dotColour: 'bg-crt-red',
        } as const;
      case 'NO CONSENSUS':
        return {
          borderColor: 'border-amber',
          glow: 'shadow-[0_0_20px_#FFDD00,0_0_40px_#FFDD00]',
          bgGlow: 'bg-amber/5',
          textColour: 'text-amber',
          textGlow: styles.glowAmber,
          dotColour: 'bg-amber',
        } as const;
    }
  })();

  return (
    <div
      className={`border ${meta.borderColor} ${meta.glow} ${meta.bgGlow}
                  rounded-lg p-6 font-mono ${styles.snapIn}`}
    >
      {/* ── Header ──────────────────────────────────────────────────── */}
      <div className="text-center">
        <p className="text-phosphor-blue/50 text-[10px] uppercase tracking-[0.2em] mb-2">
          Consensus Verdict
        </p>
        <div className="flex items-center justify-center gap-3">
          <span className={`inline-block w-3 h-3 rounded-full ${meta.dotColour}`}
                style={{ boxShadow: `0 0 6px ${consensus === 'YES' ? '#00FF41' : consensus === 'NO' ? '#FF3030' : '#FFDD00'}` }} />
          <h2 className={`text-3xl font-bold tracking-wider ${meta.textGlow} ${meta.textColour}`}>
            {consensus}
          </h2>
        </div>
      </div>

      {/* ── Final answer ────────────────────────────────────────────── */}
      {finalAnswer && (
        <div className="mt-5 pt-4 border-t border-phosphor-blue/15">
          <p className="text-phosphor-blue/40 text-[10px] uppercase tracking-[0.15em] mb-2">
            Final Analysis
          </p>
          <p className={`${styles.glowGreen} text-sm leading-relaxed text-phosphor-green/90`}>
            {finalAnswer}
          </p>
        </div>
      )}
    </div>
  );
}
