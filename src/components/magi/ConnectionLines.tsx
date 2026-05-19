import { useMemo } from 'react';
import magiStyles from './magi.module.css';

export interface Point {
  /** X position as percentage (0–100) of container width */
  x: number;
  /** Y position as percentage (0–100) of container height */
  y: number;
}

interface ConnectionLinesProps {
  /** Center positions of each MAGI block (as percentages) */
  positions: Point[];
  /** Pixel width of the container the SVG overlays */
  containerWidth: number;
  /** Pixel height of the container the SVG overlays */
  containerHeight: number;
}

/**
 * SVG overlay that draws animated dashed connecting lines between all
 * MAGI block positions (complete graph).
 *
 * The lines use a hard-cut steps() animation for the dash offset,
 * consistent with the CRT aesthetic.
 */
export default function ConnectionLines({
  positions,
  containerWidth,
  containerHeight,
}: ConnectionLinesProps) {
  // Build SVG path data for every pair of positions
  const pathData = useMemo(() => {
    if (positions.length < 2) return [];

    const lines: string[] = [];

    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        const x1 = (positions[i].x / 100) * containerWidth;
        const y1 = (positions[i].y / 100) * containerHeight;
        const x2 = (positions[j].x / 100) * containerWidth;
        const y2 = (positions[j].y / 100) * containerHeight;
        lines.push(`M${x1.toFixed(1)},${y1.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)}`);
      }
    }

    return lines;
  }, [positions, containerWidth, containerHeight]);

  if (pathData.length === 0) return null;

  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none z-0"
      width={containerWidth}
      height={containerHeight}
      style={{ overflow: 'visible' }}
    >
      {pathData.map((d, i) => (
        <path
          key={i}
          d={d}
          stroke="#00AAFF"
          strokeWidth={1}
          fill="none"
          strokeDasharray="6 4"
          opacity={0.35}
          className={magiStyles.dashMove}
        />
      ))}
    </svg>
  );
}
