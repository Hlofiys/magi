/**
 * Synthesis API Route (Task 5.5).
 *
 * Accepts POST requests containing the original question, all MAGI responses,
 * and consensus information. Builds a synthesis prompt using
 * `buildSynthesisPrompt`, sends it to a configured LLM, and returns the
 * synthesised final answer.
 */

import type { NextApiRequest, NextApiResponse } from 'next';
import type { MagiResponse } from '@/types';
import { buildSynthesisPrompt } from '@/lib/synthesisPrompt';
import { calculateConsensus } from '@/lib/consensus';

// ─── Types ─────────────────────────────────────────────────────────────────

interface ProviderConfig {
  baseUrl: string;
  apiKey?: string;
}

interface SynthesisRequestBody {
  /** Provider connection details for the synthesis model. */
  providerConfig: ProviderConfig;
  /** Model identifier to use for synthesis. */
  modelId: string;
  /** All individual MAGI responses. */
  magiResponses: MagiResponse[];
  /** The original question. */
  question: string;
  /** Sampling temperature. Optional, defaults to 0.3. */
  temperature?: number;
  /** Maximum tokens to generate. Optional, defaults to 512. */
  max_tokens?: number;
  /** Thinking/reasoning effort level for supported providers (OpenAI, Anthropic). Optional, omitted if not provided or unsupported. */
  thinkingLevel?: 'low' | 'medium' | 'high';
}

interface SynthesisSuccessResponse {
  finalAnswer: string;
}

interface SynthesisErrorResponse {
  error: string;
  detail?: string;
}

// ─── Config ─────────────────────────────────────────────────────────────────

const REQUEST_TIMEOUT_MS = 30_000;
const MAX_RETRIES = 3;
const RETRY_DELAYS = [1000, 2000, 4000];

// ─── Thinking Parameter Helpers ─────────────────────────────────────────────

/**
 * Map a thinkingLevel to provider-specific request parameters.
 * Only OpenAI and Anthropic are known to support this feature.
 * Returns `null` for unknown/unsupported providers so the caller can skip it.
 */
function mapThinkingParameter(
  thinkingLevel: 'low' | 'medium' | 'high' | undefined,
  baseUrl: string,
): Record<string, unknown> | null {
  if (!thinkingLevel) return null;

  const url = baseUrl.toLowerCase();

  if (url.includes('openai.com') || url.includes('api.openai')) {
    return { reasoning_effort: thinkingLevel };
  }

  if (url.includes('anthropic') || url.includes('claude')) {
    const budgetMap = { low: 1024, medium: 4096, high: 16384 };
    return {
      thinking: {
        type: 'enabled',
        budget_tokens: budgetMap[thinkingLevel],
      },
    };
  }

  // Unknown provider — return null so the param is omitted with no error
  return null;
}

// ─── Handler ───────────────────────────────────────────────────────────────

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<SynthesisSuccessResponse | SynthesisErrorResponse>,
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = req.body as SynthesisRequestBody;

  // ── Validate ──────────────────────────────────────────────────────────
  if (!body.providerConfig || !body.modelId) {
    return res.status(400).json({
      error: 'Missing required fields: providerConfig, modelId',
    });
  }

  if (!body.providerConfig.baseUrl) {
    return res.status(400).json({
      error: 'providerConfig.baseUrl is required',
    });
  }

  if (!body.question) {
    return res.status(400).json({
      error: 'question is required',
    });
  }

  if (!Array.isArray(body.magiResponses) || body.magiResponses.length === 0) {
    return res.status(400).json({
      error: 'magiResponses must be a non-empty array',
    });
  }

  // ── Build synthesis prompt ────────────────────────────────────────────
  const { providerConfig, modelId, magiResponses, question } = body;
  const temperature = body.temperature ?? 0.3;
  const max_tokens = body.max_tokens ?? 512;

  const consensus = calculateConsensus(magiResponses, magiResponses.length);
  const synthesisPrompt = buildSynthesisPrompt(question, magiResponses, consensus);

  // ── Call the LLM ──────────────────────────────────────────────────────
  const baseUrl = providerConfig.baseUrl.replace(/\/+$/, '');
  const url = `${baseUrl}/chat/completions`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (providerConfig.apiKey) {
    headers['Authorization'] = `Bearer ${providerConfig.apiKey}`;
  }

  // Build request body, conditionally merging thinking parameters
  const requestBody: Record<string, unknown> = {
    model: modelId,
    messages: [
      {
        role: 'user',
        content: synthesisPrompt,
      },
    ],
    temperature,
    max_tokens,
  };
  const thinkingParams = mapThinkingParameter(body.thinkingLevel, baseUrl);
  if (thinkingParams) {
    Object.assign(requestBody, thinkingParams);
  }

  // Retry loop: retry only on empty content or malformed JSON.
  // Non-OK HTTP responses and network/abort errors fail immediately.
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const upstreamRes = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!upstreamRes.ok) {
        let errorDetail = '';
        try {
          errorDetail = await upstreamRes.text();
        } catch {
          errorDetail = `Upstream provider returned status ${upstreamRes.status}`;
        }
        return res.status(upstreamRes.status).json({
          error: 'Upstream provider returned an error during synthesis',
          detail: errorDetail,
        });
      }

      let data: any;
      try {
        data = await upstreamRes.json();
      } catch {
        if (attempt < MAX_RETRIES - 1) {
          await new Promise((r) => setTimeout(r, RETRY_DELAYS[attempt]));
          continue;
        }
        return res.status(502).json({
          error: 'Synthesis returned empty response',
          detail: 'Invalid JSON from upstream provider',
        });
      }

      const finalAnswer: string =
        data.choices?.[0]?.message?.content?.trim() ?? '';

      if (!finalAnswer) {
        if (attempt < MAX_RETRIES - 1) {
          await new Promise((r) => setTimeout(r, RETRY_DELAYS[attempt]));
          continue;
        }
        return res.status(502).json({
          error: 'Synthesis returned empty response',
        });
      }

      return res.status(200).json({ finalAnswer });
    } catch (err) {
      clearTimeout(timeoutId);

      // Network/abort errors — fail immediately, no retry
      if (err instanceof Error && err.name === 'AbortError') {
        return res.status(504).json({
          error: 'Synthesis request timed out',
          detail: `Upstream provider did not respond within ${REQUEST_TIMEOUT_MS / 1000}s`,
        });
      }

      const msg = err instanceof Error ? err.message : 'Unknown error';
      return res.status(502).json({
        error: 'Failed to reach upstream provider during synthesis',
        detail: msg,
      });
    }
  }

  // Fallback: should not be reached
  return res.status(502).json({
    error: 'Synthesis returned empty response',
  });
}
