import type { Magi } from '@/types';

/**
 * Default "NERV MAGI" preset data.
 *
 * Returns the three MAGI personalities from the Evangelion series:
 * - **Melchior**  – motherly / compassionate
 * - **Balthasar** – logical / scientific
 * - **Casper**    – emotional / intuitive
 *
 * The returned objects omit `modelId` and `providerId` because the user
 * must assign a model to each MAGI manually.
 */
export function createDefaultPreset(): Omit<Magi, 'modelId' | 'providerId'>[] {
  return [
    {
      id: 'melchior',
      name: 'Melchior',
      personality:
        'Motherly and compassionate. She evaluates questions with empathy '
        + 'and considers the human element above all else.',
    },
    {
      id: 'balthasar',
      name: 'Balthasar',
      personality:
        'Logical and scientific. She approaches every question with cold, '
        + 'hard logic and data-driven reasoning.',
    },
    {
      id: 'casper',
      name: 'Casper',
      personality:
        'Emotional and intuitive. She trusts her gut feelings and considers '
        + 'the emotional impact of decisions.',
    },
  ];
}

/**
 * Alias for {@link createDefaultPreset} that reads more naturally
 * when loading the NERV MAGI configuration.
 */
export function loadNervMagiPreset(): Omit<Magi, 'modelId' | 'providerId'>[] {
  return createDefaultPreset();
}
