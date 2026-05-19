// ─── Core domain types ────────────────────────────────────────────────────

/** The possible verdicts a MAGI can return. */
export type Verdict = 'YES' | 'NO' | 'ABSTAIN' | 'ERROR';

/** Tracks the lifecycle of a single MAGI during deliberation. */
export type MagiState = 'IDLE' | 'THINKING' | 'RESULT' | 'REVEALED' | 'ERROR';

/** Top-level application phase. */
export type AppState =
  | 'SETUP'        // Configuring providers / models / magis
  | 'QUESTIONING'  // Entering a question
  | 'DELIBERATING' // MAGIs are thinking
  | 'SYNTHESIS'    // Synthesising results
  | 'RESULT';      // Final answer displayed

// ─── Data entities ────────────────────────────────────────────────────────

export interface Model {
  id: string;
  name: string;     // User-friendly label (display name)
  modelId: string;  // Actual API model identifier (e.g. "gpt-4", "claude-3-opus-20240229")
  providerId: string;
  thinkingLevel?: 'low' | 'medium' | 'high';
}

export interface Provider {
  id: string;
  name: string;
  baseUrl: string;
  apiKey?: string;
  models: Model[];
}

export interface Magi {
  id: string;
  name: string;
  personality: string;
  modelId: string;
  providerId: string;
}

export interface SynthesisConfig {
  modelId: string;
  providerId: string;
}

// ─── Runtime / API response types ─────────────────────────────────────────

export interface MagiResponse {
  magiId: string;
  verdict: Verdict;
  explanation: string;
  rawResponse?: string;
}

export interface ConsensusResult {
  consensus: 'YES' | 'NO' | 'NO CONSENSUS';
  finalAnswer: string;
  magiResponses: MagiResponse[];
  timestamp: number;
}
