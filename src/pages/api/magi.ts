/**
 * MAGI LLM Proxy API Route (Tasks 5.1-5.3).
 *
 * Accepts POST requests and forwards them to an OpenAI-compatible chat
 * completion endpoint. Supports:
 * - Configurable provider (baseUrl + apiKey) in the request body
 * - Custom model selection
 * - Temperature and max_tokens overrides
 * - 30-second timeout via AbortController
 * - Proper error handling and status codes
 */

import type { NextApiRequest, NextApiResponse } from 'next';

// ─── Types ─────────────────────────────────────────────────────────────────

interface ProviderConfig {
  baseUrl: string;
  apiKey?: string;
}

interface MagiRequestBody {
  /** Provider connection details (baseUrl + apiKey). */
  providerConfig: ProviderConfig;
  /** Model identifier to use for completion. */
  modelId: string;
  /** Chat messages in OpenAI-compatible format. */
  messages: Array<{ role: string; content: string }>;
  /** Sampling temperature (0-2). Optional, defaults to 0.3. */
  temperature?: number;
  /** Maximum number of tokens to generate. Optional, defaults to 1024. */
  max_tokens?: number;
  /** Thinking/reasoning effort level for supported providers (OpenAI, Anthropic). Optional, omitted if not provided or unsupported. */
  thinkingLevel?: 'low' | 'medium' | 'high';
}

interface MagiSuccessResponse {
  choices: Array<{
    message: {
      role: string;
      content: string;
    };
    finish_reason?: string;
    index?: number;
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
  model?: string;
}

interface MagiErrorResponse {
  error: string;
  detail?: string;
}

// ─── Config ─────────────────────────────────────────────────────────────────

/** Maximum time (ms) to wait for the upstream LLM provider to respond. */
const REQUEST_TIMEOUT_MS = 30_000;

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
  res: NextApiResponse<MagiSuccessResponse | MagiErrorResponse>,
) {
  // ── Task 5.1: Accept only POST requests ────────────────────────────────
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // ── Validate request body ──────────────────────────────────────────────
  const body = req.body as MagiRequestBody;

  if (!body.providerConfig || !body.modelId || !body.messages) {
    return res.status(400).json({
      error: 'Missing required fields: providerConfig, modelId, messages',
    });
  }

  const { providerConfig, modelId, messages } = body;

  if (!providerConfig.baseUrl) {
    return res.status(400).json({
      error: 'providerConfig.baseUrl is required',
    });
  }

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({
      error: 'messages must be a non-empty array',
    });
  }

  // ── Task 5.2: Forward to the provider's API ───────────────────────────
  const temperature = body.temperature ?? 0.3;
  const max_tokens = body.max_tokens ?? 1024;

  // Normalise baseUrl: remove trailing slash if present
  const baseUrl = providerConfig.baseUrl.replace(/\/+$/, '');
  const url = `${baseUrl}/chat/completions`;

  // Build headers — only include Authorization if an apiKey is provided
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (providerConfig.apiKey) {
    headers['Authorization'] = `Bearer ${providerConfig.apiKey}`;
  }

  // ── Task 5.3: Timeout + error handling ────────────────────────────────
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const thinkingParams = mapThinkingParameter(body.thinkingLevel, baseUrl);
    const requestBody: Record<string, unknown> = {
      model: modelId,
      messages,
      temperature,
      max_tokens,
    };
    if (thinkingParams) {
      Object.assign(requestBody, thinkingParams);
    }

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
        const errBody = await upstreamRes.text();
        errorDetail = errBody;
      } catch {
        errorDetail = `Upstream provider returned status ${upstreamRes.status}`;
      }

      return res.status(upstreamRes.status).json({
        error: 'Upstream provider returned an error',
        detail: errorDetail,
      });
    }

    // Stream the response back to the client
    const data: MagiSuccessResponse = await upstreamRes.json();
    return res.status(200).json(data);
  } catch (err) {
    clearTimeout(timeoutId);

    if (err instanceof Error && err.name === 'AbortError') {
      return res.status(504).json({
        error: 'Request timed out',
        detail: `Upstream provider did not respond within ${REQUEST_TIMEOUT_MS / 1000}s`,
      });
    }

    const msg = err instanceof Error ? err.message : 'Unknown error';
    return res.status(502).json({
      error: 'Failed to reach upstream provider',
      detail: msg,
    });
  }
}
