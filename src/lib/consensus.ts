/**
 * Consensus engine for the MAGI system.
 *
 * Provides functions to:
 * - Count votes and determine consensus (Task 6.1)
 * - Execute parallel MAGI queries (Task 6.2)
 * - Build the final result object (Task 6.5)
 *
 * Edge case handling (Task 6.4):
 * - Ties → NO CONSENSUS
 * - All abstain → NO CONSENSUS
 * - Partial errors → counted as ABSTAIN for consensus purposes;
 *   the ERROR verdict is preserved in the individual MagiResponse
 */

import type { Magi, MagiResponse, Provider, Model, ConsensusResult, Verdict } from '@/types';
import { parseMagiResponse } from '@/lib/responseParser';

// ─── Task 6.1: Consensus counting ──────────────────────────────────────────

export type ConsensusType = 'YES' | 'NO' | 'NO CONSENSUS';

export interface VoteCounts {
  yes: number;
  no: number;
  abstain: number;
  error: number;
}

/**
 * Count the votes from an array of MAGI responses.
 *
 * Errors are counted separately but treated as abstentions for
 * consensus calculation.
 */
export function countVotes(magiResponses: MagiResponse[]): VoteCounts {
  const counts: VoteCounts = { yes: 0, no: 0, abstain: 0, error: 0 };

  for (const response of magiResponses) {
    switch (response.verdict) {
      case 'YES':
        counts.yes++;
        break;
      case 'NO':
        counts.no++;
        break;
      case 'ABSTAIN':
        counts.abstain++;
        break;
      case 'ERROR':
        counts.error++;
        break;
    }
  }

  return counts;
}

/**
 * Determine the consensus from an array of MAGI responses.
 *
 * Rules:
 * - Majority requires strictly more than 50% of `totalMagis`.
 * - Ties result in NO CONSENSUS.
 * - All abstain (or all error) results in NO CONSENSUS.
 * - Partial errors are counted as ABSTAIN for the consensus calculation
 *   (i.e., they reduce the effective vote count but don't block consensus).
 *
 * @param magiResponses - The responses from each MAGI.
 * @param totalMagis    - The total number of MAGI cores (used to compute majority).
 * @returns The consensus type.
 */
export function calculateConsensus(
  magiResponses: MagiResponse[],
  totalMagis: number,
): ConsensusType {
  const counts = countVotes(magiResponses);

  // Threshold for strict majority (> 50% of total MAGIs)
  const majorityThreshold = totalMagis / 2;

  if (counts.yes > majorityThreshold) {
    return 'YES';
  }

  if (counts.no > majorityThreshold) {
    return 'NO';
  }

  // No group has a strict majority → NO CONSENSUS
  // This covers ties, all abstain, all error, and mixed scenarios
  // where no side exceeds 50%.
  return 'NO CONSENSUS';
}

// ─── Task 6.2: Parallel MAGI query execution ───────────────────────────────

/**
 * Build a chat completion prompt for a single MAGI, incorporating its
 * personality description.
 *
 * @param question - The question to ask.
 * @param magi     - The MAGI core configuration (includes personality).
 * @returns An array of chat messages suitable for an OpenAI-compatible API.
 */
function buildMagiPrompt(
  question: string,
  magi: Magi,
): Array<{ role: string; content: string }> {
  return [
    {
      role: 'system',
      content: [
        `You are ${magi.name}, one of the three MAGI supercomputer cores at NERV.`,
        `Your personality: ${magi.personality}`,
        '',
        'You must respond to the following question with your verdict.',
        'Respond with a JSON object in the following format:',
        '{',
        '  "verdict": "YES" | "NO" | "ABSTAIN",',
        '  "explanation": "Your reasoning here"',
        '}',
        '',
        'Choose YES if you agree/approve, NO if you disagree/reject,',
        'or ABSTAIN if you cannot reach a conclusion.',
      ].join('\n'),
    },
    {
      role: 'user',
      content: question,
    },
  ];
}

/**
 * Execute queries against all MAGI cores in parallel.
 *
 * Each MAGI's prompt is sent to its configured LLM provider via the
 * `/api/magi` internal API route. Errors for individual MAGIs are
 * caught and returned as ERROR verdicts so that one failing MAGI
 * does not prevent the others from being evaluated.
 *
 * @param question    - The question to pose to all MAGIs.
 * @param magis       - Array of MAGI core configurations.
 * @param providerMap - Map of provider IDs to Provider configs (used to
 *                      extract baseUrl and apiKey for each MAGI).
 * @returns A promise that resolves to an array of MagiResponse objects
 *          (one per MAGI, in the same order as the input `magis` array).
 */
export async function queryAllMagis(
  question: string,
  magis: Magi[],
  providerMap: Record<string, Provider>,
  modelMap: Record<string, Model>,
): Promise<MagiResponse[]> {
  const baseUrl = typeof window !== 'undefined'
    ? window.location.origin
    : process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

  const results = await Promise.all(
    magis.map(async (magi) => {
      const provider = providerMap[magi.providerId];
      const model = modelMap[magi.modelId];
      if (!provider || !model) {
        return {
          magiId: magi.id,
          verdict: 'ERROR' as Verdict,
          explanation: `MAGI ${magi.name} is not fully configured (missing provider or model).`,
        };
      }

      try {
        const messages = buildMagiPrompt(question, magi);

        const MAX_ATTEMPTS = 3;
        const RETRY_DELAYS = [1000, 2000, 4000];

        for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
          try {
            const response = await fetch(`${baseUrl}/api/magi`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                providerConfig: {
                  baseUrl: provider.baseUrl,
                  apiKey: provider.apiKey,
                },
                modelId: model.modelId,
                messages,
                temperature: 0.3,
                max_tokens: 512,
                ...(model.thinkingLevel && { thinkingLevel: model.thinkingLevel }),
              }),
            });

            if (!response.ok) {
              const errorBody = await response.text().catch(() => 'Unknown error');
              return {
                magiId: magi.id,
                verdict: 'ERROR' as Verdict,
                explanation: `API error ${response.status}: ${errorBody}`,
              };
            }

            let data: any;
            try {
              data = await response.json();
            } catch {
              if (attempt < MAX_ATTEMPTS - 1) {
                await new Promise(r => setTimeout(r, RETRY_DELAYS[attempt]));
                continue;
              }
              return {
                magiId: magi.id,
                verdict: 'ERROR' as Verdict,
                explanation: 'Invalid JSON response',
              };
            }

            const llmContent: string =
              data.choices?.[0]?.message?.content ?? '';

            if (!llmContent) {
              if (attempt < MAX_ATTEMPTS - 1) {
                await new Promise(r => setTimeout(r, RETRY_DELAYS[attempt]));
                continue;
              }
              return {
                magiId: magi.id,
                verdict: 'ERROR' as Verdict,
                explanation: 'Empty response after retries',
              };
            }

            const parsed = parseMagiResponse(llmContent);
            return {
              magiId: magi.id,
              verdict: parsed.verdict,
              explanation: parsed.explanation,
              rawResponse: parsed.rawResponse,
            };
          } catch (err) {
            // Network/fetch errors — do NOT retry, propagate to outer catch
            throw err;
          }
        }

        // Fallback (should not be reached)
        return {
          magiId: magi.id,
          verdict: 'ERROR' as Verdict,
          explanation: 'Failed to query MAGI after retries',
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        return {
          magiId: magi.id,
          verdict: 'ERROR' as Verdict,
          explanation: `Failed to query MAGI: ${msg}`,
        };
      }
    }),
  );

  return results;
}

// ─── Task 6.5: Build result object ─────────────────────────────────────────

/**
 * Build a complete {@link ConsensusResult} object.
 *
 * @param question       - The original question.
 * @param magiResponses  - The responses from each MAGI core.
 * @param finalAnswer    - The synthesised final answer.
 * @returns A fully populated ConsensusResult with timestamp set to Date.now().
 */
export function buildConsensusResult(
  question: string,
  magiResponses: MagiResponse[],
  finalAnswer: string,
): ConsensusResult {
  const consensus = calculateConsensus(magiResponses, magiResponses.length);

  return {
    consensus,
    finalAnswer,
    magiResponses,
    timestamp: Date.now(),
  };
}
