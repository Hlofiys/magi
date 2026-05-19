/**
 * Synthesis prompt builder.
 *
 * Constructs a prompt that asks the synthesis model to produce a concise
 * final answer (2-3 sentences) based on the consensus and individual MAGI
 * explanations.
 */

import type { MagiResponse } from '@/types';

/**
 * Build a synthesis prompt combining the original question, the MAGI responses,
 * and the computed consensus.
 *
 * @param question       - The original question posed to the MAGI system.
 * @param magiResponses  - The individual responses from each MAGI.
 * @param consensus      - The final consensus ('YES', 'NO', or 'NO CONSENSUS').
 * @returns A formatted prompt string ready to send to an LLM.
 */
export function buildSynthesisPrompt(
  question: string,
  magiResponses: MagiResponse[],
  consensus: string,
): string {
  const responsesBlock = magiResponses
    .map(
      (r, i) =>
        `MAGI ${i + 1} (ID: ${r.magiId}):\n` +
        `  Verdict: ${r.verdict}\n` +
        `  Explanation: ${r.explanation}`,
    )
    .join('\n\n');

  return [
    'You are the MAGI Synthesis System. Your role is to synthesize the deliberations',
    'of the three MAGI supercomputer cores into a single, concise final answer.',
    '',
    'Consider each MAGI\'s verdict and explanation to produce a well-rounded response',
    'that reflects the collective wisdom of all cores.',
    '',
    '---',
    '',
    `QUESTION: ${question}`,
    '',
    'INDIVIDUAL MAGI RESPONSES:',
    responsesBlock,
    '',
    `CONSENSUS: ${consensus}`,
    '',
    '---',
    '',
    'Based on the above, provide a final answer of 2-3 sentences that:',
    '1. Clearly states the answer to the question.',
    '2. References the consensus among the MAGI cores.',
    '3. Acknowledges any dissenting opinions if applicable.',
    '',
    'Respond with ONLY the final answer text — no preamble, no JSON formatting.',
  ].join('\n');
}
