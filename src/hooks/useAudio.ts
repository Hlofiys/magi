/**
 * useAudio Hook — Evangelion MAGI System
 *
 * Placeholder audio hook for future implementation of the MAGI System sound
 * design.  Each function is a no-op with a TODO comment describing the
 * expected audio event.
 *
 * ─── Expected Audio Events ───────────────────────────────────────────────
 *
 * | Event               | Timing                        | Sound Design Notes            |
 * |---------------------|-------------------------------|-------------------------------|
 * | playBootSound       | App initialisation            | Low-frequency hum + click     |
 * | playThinkingSound   | MAGI deliberation starts      | Digital processing loop       |
 * | playResultSound     | MAGI returns a verdict        | Distinct per verdict (YES/NO) |
 * | playErrorSound      | Error boundary or API failure | Alert / warning tone          |
 *
 * ─── Implementation Notes ────────────────────────────────────────────────
 *
 * - Use the Web Audio API (AudioContext / OscillatorNode) for synthesis
 *   rather than pre-recorded assets — fits the CRT/retro aesthetic.
 * - Consider gain ramping to avoid clicks on start/stop.
 * - Keep all samples short (< 2 s) to avoid disrupting the interface.
 * - Respect the user's system audio preferences (prefers-reduced-motion?).
 *
 * Usage:
 *   import { useAudio } from '@/hooks/useAudio';
 *   const { playBootSound, playThinkingSound, playResultSound, playErrorSound } = useAudio();
 */

export interface AudioHook {
  /** Play the system boot-up sound on initialisation. */
  playBootSound: () => void;
  /** Play a processing loop while MAGI cores are deliberating. */
  playThinkingSound: () => void;
  /** Play a verdict-arrived sound when a MAGI returns a result. */
  playResultSound: () => void;
  /** Play an alert/warning sound on errors. */
  playErrorSound: () => void;
}

/**
 * Placeholder audio hook — all functions are no-ops.
 *
 * TODO: Implement using Web Audio API:
 *   - Create a single AudioContext instance (lazy-init on first user gesture).
 *   - Use OscillatorNode with square/sawtooth waves for retro feel.
 *   - Apply gain envelope (attack 0s, sustain short, release quick).
 *   - playThinkingSound could be a looping low-freq hum.
 *   - playResultSound could have different pitches per verdict type.
 */
export function useAudio(): AudioHook {
  return {
    playBootSound: () => {
      // TODO: Play boot-up sound — brief low-frequency ascending tone
      // Example: OscillatorNode (80 Hz → 200 Hz, square wave, 300 ms duration)
    },
    playThinkingSound: () => {
      // TODO: Play thinking loop — soft intermittent processing clicks/tick
      // Example: Short burst of white noise or periodic low-volume oscillator
    },
    playResultSound: () => {
      // TODO: Play result notification — distinct tone per verdict type
      // Example: YES = two ascending beeps, NO = descending beep, ABSTAIN = flat tone
    },
    playErrorSound: () => {
      // TODO: Play error alert — harsh/urgent tone
      // Example: Rapid alternating frequencies (like a warning siren)
    },
  };
}
