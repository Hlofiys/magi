import styles from '@/styles/crt.module.css';

interface MagiStatus {
  name: string;
  status: 'thinking' | 'done' | 'error';
}

interface StatusIndicatorProps {
  magiStatuses: MagiStatus[];
}

/**
 * Status indicator showing the deliberation progress of each MAGI core.
 *
 * Displays a list of MAGI names with coloured dots:
 * - blue (pulsing) = currently thinking
 * - green = finished with a verdict
 * - red = encountered an error
 *
 * Shown below the question input during active queries.
 */
export default function StatusIndicator({ magiStatuses }: StatusIndicatorProps) {
  if (magiStatuses.length === 0) return null;

  const allDone = magiStatuses.every((m) => m.status !== 'thinking');
  const hasThinking = magiStatuses.some((m) => m.status === 'thinking');

  return (
    <div className="w-full max-w-2xl font-mono">
      <div className="flex items-center justify-between mb-2">
        <p className="text-[10px] uppercase tracking-[0.15em] text-phosphor-blue/50">
          MAGI Core Status
        </p>
        {hasThinking && (
          <span className={`${styles.blink} text-[10px] text-phosphor-blue`}>
            DELIBERATING...
          </span>
        )}
        {allDone && (
          <span className="text-[10px] text-phosphor-green/60">
            COMPLETE
          </span>
        )}
      </div>
      <div className="flex gap-4 flex-wrap">
        {magiStatuses.map((ms) => {
          const isThinking = ms.status === 'thinking';
          const isDone = ms.status === 'done';
          const isError = ms.status === 'error';

          const dotColor = isThinking
            ? 'bg-phosphor-blue'
            : isDone
            ? 'bg-phosphor-green'
            : 'bg-crt-red';

          const glow = isThinking
            ? 'shadow-[0_0_6px_#00AAFF]'
            : isDone
            ? 'shadow-[0_0_6px_#00FF41]'
            : 'shadow-[0_0_6px_#FF3030]';

          const textColor = isThinking
            ? 'text-phosphor-blue'
            : isDone
            ? 'text-phosphor-green'
            : 'text-crt-red';

          return (
            <div
              key={ms.name}
              className="flex items-center gap-2 px-3 py-1.5 border border-phosphor-blue/20 rounded"
            >
              <span
                className={`inline-block w-2.5 h-2.5 rounded-full ${dotColor} ${glow} ${isThinking ? styles.pulse : ''}`}
              />
              <span className={`text-xs uppercase tracking-wider ${textColor}`}>
                {ms.name}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
