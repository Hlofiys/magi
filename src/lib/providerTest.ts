/**
 * Provider Test Utilities — Evangelion MAGI System
 *
 * Helper functions for testing connectivity to LLM provider endpoints.
 * Supports validation of provider URLs and basic reachability checks.
 *
 * ─── Supported Providers ─────────────────────────────────────────────────
 *
 * | Provider   | Base URL                              | Auth              |
 * |------------|---------------------------------------|-------------------|
 * | OpenAI     | https://api.openai.com/v1             | Bearer API Key    |
 * | Ollama     | http://localhost:11434/v1              | None (local)      |
 * | Anthropic  | https://api.anthropic.com/v1           | x-api-key header  |
 * | Google AI  | https://generativelanguage.googleapis.com | API key (query) |
 * | Together   | https://api.together.xyz/v1            | Bearer API Key    |
 * | Groq       | https://api.groq.com/openai/v1         | Bearer API Key    |
 * | Perplexity | https://api.perplexity.ai              | Bearer API Key    |
 * | OpenRouter | https://openrouter.ai/api/v1           | Bearer API Key    |
 * | DeepSeek   | https://api.deepseek.com/v1            | Bearer API Key    |
 * | LocalAI    | http://localhost:8080/v1               | None (local)      |
 *
 * ─── Usage ───────────────────────────────────────────────────────────────
 *
 *   import { testProviderConnectivity } from '@/lib/providerTest';
 *
 *   const result = await testProviderConnectivity({
 *     baseUrl: 'https://api.openai.com/v1',
 *     apiKey: 'sk-...',
 *   });
 *
 *   console.log(result.ok);    // true | false
 *   console.log(result.error); // string | undefined
 */

// ─── Types ──────────────────────────────────────────────────────────────────

export interface ProviderTestConfig {
  /** Base URL of the provider API (e.g. "https://api.openai.com/v1"). */
  baseUrl: string;
  /** Optional API key for authenticated providers. */
  apiKey?: string;
  /** Timeout in milliseconds. Defaults to 10_000. */
  timeoutMs?: number;
}

export interface ProviderTestResult {
  /** Whether the provider endpoint is reachable. */
  ok: boolean;
  /** Human-readable status message. */
  message: string;
  /** HTTP status code if a response was received. */
  status?: number;
  /** Error detail on failure. */
  error?: string;
  /** Response time in milliseconds. */
  latencyMs?: number;
}

// ─── Constants ──────────────────────────────────────────────────────────────

const DEFAULT_TIMEOUT_MS = 10_000;

/**
 * Known provider URL patterns and their expected auth mechanisms.
 * Used for validation hints.
 */
export const KNOWN_PROVIDERS = [
  { name: 'OpenAI', urlPattern: 'api.openai.com', auth: 'Bearer' },
  { name: 'Ollama', urlPattern: 'localhost:11434', auth: 'none' },
  { name: 'Anthropic', urlPattern: 'api.anthropic.com', auth: 'x-api-key' },
  { name: 'Google AI', urlPattern: 'generativelanguage.googleapis.com', auth: 'query-key' },
  { name: 'Together', urlPattern: 'api.together.xyz', auth: 'Bearer' },
  { name: 'Groq', urlPattern: 'api.groq.com', auth: 'Bearer' },
  { name: 'Perplexity', urlPattern: 'api.perplexity.ai', auth: 'Bearer' },
  { name: 'OpenRouter', urlPattern: 'openrouter.ai', auth: 'Bearer' },
  { name: 'DeepSeek', urlPattern: 'api.deepseek.com', auth: 'Bearer' },
  { name: 'LocalAI', urlPattern: 'localhost:8080', auth: 'none' },
] as const;

// ─── Validation ─────────────────────────────────────────────────────────────

/**
 * Validate that a provider base URL is syntactically correct.
 * Does NOT check reachability.
 */
export function validateProviderUrl(url: string): { valid: boolean; error?: string } {
  if (!url || url.trim().length === 0) {
    return { valid: false, error: 'URL is empty' };
  }

  try {
    const parsed = new URL(url);
    if (!parsed.protocol.startsWith('http')) {
      return { valid: false, error: 'URL must use http or https protocol' };
    }
    if (!parsed.hostname) {
      return { valid: false, error: 'URL is missing a hostname' };
    }
    return { valid: true };
  } catch {
    return { valid: false, error: 'URL is malformed — provide a valid HTTP(S) URL' };
  }
}

/**
 * Identify a known provider from the base URL.
 */
export function identifyProvider(baseUrl: string): string | null {
  const url = baseUrl.toLowerCase();
  for (const provider of KNOWN_PROVIDERS) {
    if (url.includes(provider.urlPattern)) {
      return provider.name;
    }
  }
  return null;
}

// ─── Connectivity test ──────────────────────────────────────────────────────

/**
 * Test basic connectivity to a provider endpoint.
 *
 * Sends a lightweight HEAD or GET request to the provider's base URL and
 * reports whether a response was received.  This is a "is it reachable?"
 * check, NOT a full API validation.
 *
 * For authenticated providers, the API key is passed in the Authorization
 * header (Bearer token).  No actual model inference is performed.
 */
export async function testProviderConnectivity(
  config: ProviderTestConfig,
): Promise<ProviderTestResult> {
  const { baseUrl, apiKey, timeoutMs = DEFAULT_TIMEOUT_MS } = config;
  const startTime = performance.now();

  // ── Validate URL ──────────────────────────────────────────────────────
  const validation = validateProviderUrl(baseUrl);
  if (!validation.valid) {
    return {
      ok: false,
      message: 'Invalid URL',
      error: validation.error,
      latencyMs: 0,
    };
  }

  // ── Normalise URL ─────────────────────────────────────────────────────
  const normalised = baseUrl.replace(/\/+$/, '');

  // ── Build request ─────────────────────────────────────────────────────
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (apiKey) {
    headers['Authorization'] = `Bearer ${apiKey}`;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    // First try a HEAD request (lighter)
    let response = await fetch(normalised, {
      method: 'HEAD',
      headers,
      signal: controller.signal,
    });

    // If HEAD fails (not allowed), fall back to GET
    if (response.status === 405 || response.status === 404) {
      response = await fetch(normalised, {
        method: 'GET',
        headers,
        signal: controller.signal,
      });
    }

    clearTimeout(timeoutId);
    const latencyMs = Math.round(performance.now() - startTime);

    const providerName = identifyProvider(baseUrl);
    const label = providerName ? `${providerName} (${baseUrl})` : baseUrl;

    if (response.ok) {
      return {
        ok: true,
        message: `${label} is reachable (${response.status} in ${latencyMs}ms)`,
        status: response.status,
        latencyMs,
      };
    }

    return {
      ok: false,
      message: `${label} responded with status ${response.status}`,
      status: response.status,
      error: `HTTP ${response.status} — ${response.statusText}`,
      latencyMs,
    };
  } catch (err) {
    clearTimeout(timeoutId);
    const latencyMs = Math.round(performance.now() - startTime);

    if (err instanceof Error && err.name === 'AbortError') {
      return {
        ok: false,
        message: `Connection timed out after ${timeoutMs}ms`,
        error: `Request to ${baseUrl} timed out — check the URL and network connectivity`,
        latencyMs,
      };
    }

    const msg = err instanceof Error ? err.message : 'Unknown error';
    return {
      ok: false,
      message: `Failed to reach provider: ${msg}`,
      error: msg,
      latencyMs,
    };
  }
}
