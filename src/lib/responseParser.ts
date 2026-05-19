/**
 * Response parser for MAGI LLM responses.
 *
 * Parses LLM output to extract a structured verdict and explanation.
 * Expected JSON format: { "verdict": "YES|NO|ABSTAIN", "explanation": "..." }
 * Falls back to regex extraction if JSON parsing fails.
 */

import type { Verdict } from '@/types';

export interface ParsedResponse {
  verdict: Verdict;
  explanation: string;
  rawResponse: string;
}

const VALID_VERDICTS: Verdict[] = ['YES', 'NO', 'ABSTAIN'];

/**
 * Attempt to extract a JSON object from a raw text response.
 * Tries the full text first, then searches for a JSON block delimited
 * by ```json ... ``` or { ... }.
 */
function extractJson(text: string): Record<string, unknown> | null {
  // Trim and try direct parse
  const trimmed = text.trim();
  try {
    const parsed = JSON.parse(trimmed);
    if (typeof parsed === 'object' && parsed !== null) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Not valid JSON — fall through to extraction strategies
  }

  // Try extracting from a JSON code block
  const jsonBlockMatch = trimmed.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/);
  if (jsonBlockMatch) {
    try {
      const parsed = JSON.parse(jsonBlockMatch[1]);
      if (typeof parsed === 'object' && parsed !== null) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      // continue to next strategy
    }
  }

  // Try extracting the first top-level JSON object via brace matching
  const braceStart = trimmed.indexOf('{');
  if (braceStart !== -1) {
    let depth = 0;
    let braceEnd = -1;
    for (let i = braceStart; i < trimmed.length; i++) {
      if (trimmed[i] === '{') depth++;
      else if (trimmed[i] === '}') {
        depth--;
        if (depth === 0) {
          braceEnd = i + 1;
          break;
        }
      }
    }
    if (braceEnd !== -1) {
      try {
        const candidate = trimmed.slice(braceStart, braceEnd);
        const parsed = JSON.parse(candidate);
        if (typeof parsed === 'object' && parsed !== null) {
          return parsed as Record<string, unknown>;
        }
      } catch {
        // not parseable
      }
    }
  }

  return null;
}

/**
 * Validate that a value is one of the allowed verdicts.
 */
function validateVerdict(value: unknown): Verdict {
  if (typeof value === 'string') {
    const upper = value.toUpperCase() as Verdict;
    if ((VALID_VERDICTS as string[]).includes(upper)) {
      return upper;
    }
  }
  return 'ERROR';
}

/**
 * Fallback extraction using regex patterns when JSON parsing fails.
 * Looks for verdict-like words and explanation-like text.
 */
function extractByRegex(text: string): { verdict: Verdict; explanation: string } {
  const upper = text.toUpperCase();

  // Look for explicit verdict keywords
  const verdictPatterns: { pattern: RegExp; verdict: Verdict }[] = [
    { pattern: /"VERDICT"\s*:\s*"YES"/, verdict: 'YES' },
    { pattern: /"VERDICT"\s*:\s*"NO"/, verdict: 'NO' },
    { pattern: /"VERDICT"\s*:\s*"ABSTAIN"/, verdict: 'ABSTAIN' },
    { pattern: /\bVERDICT\s*[:=]\s*YES\b/, verdict: 'YES' },
    { pattern: /\bVERDICT\s*[:=]\s*NO\b/, verdict: 'NO' },
    { pattern: /\bVERDICT\s*[:=]\s*ABSTAIN\b/, verdict: 'ABSTAIN' },
  ];

  for (const { pattern, verdict } of verdictPatterns) {
    if (pattern.test(upper)) {
      return { verdict, explanation: text };
    }
  }

  // If no structured verdict, try to infer from the overall tone
  // (presence of agreement/affirmation words vs disagreement)
  const positiveWords = /\b(YES|AFFIRMATIVE|AGREE|APPROVE|CONFIRM|SUPPORT|CONSENT)\b/;
  const negativeWords = /\b(NO|NEGATIVE|DISAGREE|REJECT|DENY|REFUSE|OPPOSE)\b/;
  const abstainWords = /\b(ABSTAIN|NEUTRAL|UNCERTAIN|UNDECIDED|PASS)\b/;

  // Prioritise explicit abstain
  if (abstainWords.test(upper)) {
    return { verdict: 'ABSTAIN', explanation: text };
  }
  if (positiveWords.test(upper) && !negativeWords.test(upper)) {
    return { verdict: 'YES', explanation: text };
  }
  if (negativeWords.test(upper) && !positiveWords.test(upper)) {
    return { verdict: 'NO', explanation: text };
  }

  return { verdict: 'ABSTAIN', explanation: text };
}

/**
 * Parse a raw LLM response string into a structured verdict and explanation.
 *
 * @param rawResponse - The raw text returned by the LLM.
 * @returns A {@link ParsedResponse} with verdict, explanation, and raw response.
 */
export function parseMagiResponse(rawResponse: string): ParsedResponse {
  const extracted = extractJson(rawResponse);

  if (extracted) {
    const verdict = validateVerdict(extracted['verdict']);
    const explanation =
      typeof extracted['explanation'] === 'string'
        ? extracted['explanation']
        : typeof extracted['explanation'] === 'undefined'
          ? rawResponse
          : JSON.stringify(extracted['explanation']);

    return { verdict, explanation, rawResponse };
  }

  // Fallback: regex / text-based extraction
  const fallback = extractByRegex(rawResponse);
  return {
    verdict: fallback.verdict,
    explanation: fallback.explanation,
    rawResponse,
  };
}
