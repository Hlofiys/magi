import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import type { Magi, MagiResponse, MagiState } from '@/types';
import MagiBlock from '@/components/magi/MagiBlock';
import ConnectionLines, { type Point } from '@/components/magi/ConnectionLines';

// ─── Types ──────────────────────────────────────────────────────────────────

type LayoutType = 'triangle' | 'circular' | 'stack';

export interface MagiData {
  magi: Magi;
  response?: MagiResponse;
  state: MagiState;
}

interface LayoutEngineProps {
  magis: MagiData[];
  onMagiClick?: (index: number) => void;
}

// ─── Constants ──────────────────────────────────────────────────────────────

const MOBILE_BREAKPOINT = 768;

// ─── Position calculators ───────────────────────────────────────────────────

/** Triangle layout: one at top, two at bottom. Only used when count === 3. */
function trianglePositions(): Point[] {
  return [
    { x: 50, y: 15 },
    { x: 15, y: 78 },
    { x: 85, y: 78 },
  ];
}

/**
 * Circular layout: positions evenly spaced around a circle.
 * Used when count >= 4.
 */
function circularPositions(count: number): Point[] {
  const cx = 50;
  const cy = 48;
  // Scale radius so more MAGIs fit without overlapping
  const radius = Math.max(25, 42 - count * 1.5);

  return Array.from({ length: count }, (_, i) => {
    const angle = (360 / count) * i - 90; // start from top
    const rad = (angle * Math.PI) / 180;
    return {
      x: cx + radius * Math.cos(rad),
      y: cy + radius * Math.sin(rad),
    };
  });
}

/** Vertical stack: evenly spaced down the centre. Used on mobile. */
function stackPositions(count: number): Point[] {
  return Array.from({ length: count }, (_, i) => ({
    x: 50,
    y: ((i + 1) / (count + 1)) * 100,
  }));
}

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Determine the layout type based on magi count and viewport width. */
function computeLayoutType(count: number, viewportWidth: number): LayoutType {
  if (viewportWidth < MOBILE_BREAKPOINT) return 'stack';
  if (count === 3) return 'triangle';
  return 'circular';
}

/** Compute pixel positions from percentage positions + container dims. */
function pctToPixel(positions: Point[], width: number, height: number): Point[] {
  return positions.map((p) => ({
    x: (p.x / 100) * width,
    y: (p.y / 100) * height,
  }));
}

// ─── Component ──────────────────────────────────────────────────────────────

export default function LayoutEngine({ magis, onMagiClick }: LayoutEngineProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [viewportWidth, setViewportWidth] = useState(MOBILE_BREAKPOINT);
  const [containerSize, setContainerSize] = useState({ width: 800, height: 600 });

  // ── Viewport resize listener ──────────────────────────────────────────
  useEffect(() => {
    function handleResize() {
      setViewportWidth(window.innerWidth);
    }

    // Set initial value
    handleResize();

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // ── Container size observer ──────────────────────────────────────────
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setContainerSize({ width, height });
      }
    });

    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ── Compute layout type & positions ──────────────────────────────────
  const count = magis.length;

  const layoutType = useMemo(
    () => computeLayoutType(count, viewportWidth),
    [count, viewportWidth],
  );

  const positions: Point[] = useMemo(() => {
    if (count === 0) return [];
    switch (layoutType) {
      case 'triangle':
        return trianglePositions();
      case 'circular':
        return circularPositions(count);
      case 'stack':
        return stackPositions(count);
    }
  }, [layoutType, count]);

  const pixelPositions = useMemo(
    () => pctToPixel(positions, containerSize.width, containerSize.height),
    [positions, containerSize.width, containerSize.height],
  );

  // ── Style builder per MAGI block ────────────────────────────────────
  const blockStyle = useCallback(
    (index: number): React.CSSProperties => {
      const pos = positions[index];
      if (!pos) return {};

      if (layoutType === 'stack') {
        // Stack uses flexbox internally – no absolute positioning
        return {};
      }

      return {
        position: 'absolute',
        left: `${pos.x}%`,
        top: `${pos.y}%`,
        transform: 'translate(-50%, -50%)',
      };
    },
    [positions, layoutType],
  );

  // ── Empty state ─────────────────────────────────────────────────────
  if (count === 0) {
    return (
      <div className="flex items-center justify-center min-h-[150px] sm:min-h-[200px]">
        <p className="text-phosphor-blue/30 text-xs sm:text-sm font-mono italic">
          No MAGI cores configured
        </p>
      </div>
    );
  }

  // ── Render ──────────────────────────────────────────────────────────
  return (
    <div
      ref={containerRef}
      className={`
        relative w-full
        ${layoutType === 'stack'
          ? 'flex flex-col items-center gap-4 sm:gap-6 py-4 sm:py-8'
          : 'min-h-[300px] sm:min-h-[500px]'}
      `}
    >
      {/* Connection lines (desktop layouts only) */}
      {layoutType !== 'stack' && pixelPositions.length >= 2 && (
        <ConnectionLines
          positions={pixelPositions}
          containerWidth={containerSize.width}
          containerHeight={containerSize.height}
        />
      )}

      {/* MAGI blocks */}
      {magis.map((data, index) => (
        <div key={data.magi.id} style={blockStyle(index)}>
          <MagiBlock
            magi={data.magi}
            response={data.response}
            state={data.state}
            onClick={() => onMagiClick?.(index)}
          />
        </div>
      ))}

      {/* Stack layout connection lines rendered below blocks */}
      {layoutType === 'stack' && pixelPositions.length >= 2 && (
        <div className="absolute inset-0 pointer-events-none">
          <ConnectionLines
            positions={pixelPositions}
            containerWidth={containerSize.width}
            containerHeight={containerSize.height}
          />
        </div>
      )}
    </div>
  );
}
