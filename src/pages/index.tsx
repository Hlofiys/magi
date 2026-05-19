import { useState, useCallback } from 'react';
import Head from 'next/head';
import { useAppStore } from '@/stores/appStore';
import { queryAllMagis, buildConsensusResult } from '@/lib/consensus';
import type { MagiResponse, MagiState } from '@/types';
import LayoutEngine, { type MagiData } from '@/components/layout/LayoutEngine';
import ConsensusPanel from '@/components/consensus/ConsensusPanel';
import QuestionInput from '@/components/question/QuestionInput';
import StatusIndicator from '@/components/status/StatusIndicator';
import SettingsPanel from '@/components/settings/SettingsPanel';
import styles from '@/styles/crt.module.css';

// ─── Types ──────────────────────────────────────────────────────────────────

/** Per-MAGI runtime state tracked locally during a deliberation cycle. */
type MagiRuntimeState = 'IDLE' | 'THINKING' | 'RESULT' | 'ERROR';

// ─── Component ──────────────────────────────────────────────────────────────

export default function Home() {
  const [settingsOpen, setSettingsOpen] = useState(false);

  // ── Store bindings ──────────────────────────────────────────────────────
  const magis = useAppStore((s) => s.magis);
  const providers = useAppStore((s) => s.providers);
  const models = useAppStore((s) => s.models);
  const synthesisConfig = useAppStore((s) => s.settings.synthesisConfig);
  const consensusResult = useAppStore((s) => s.consensusResult);
  const isLoading = useAppStore((s) => s.isLoading);
  const error = useAppStore((s) => s.error);

  const setIsLoading = useAppStore((s) => s.setIsLoading);
  const setConsensusResult = useAppStore((s) => s.setConsensusResult);
  const setAppState = useAppStore((s) => s.setAppState);
  const setError = useAppStore((s) => s.setError);

  // ── Per-MAGI runtime tracking ──────────────────────────────────────────
  const [magiRuntimeStates, setMagiRuntimeStates] = useState<
    Record<string, MagiRuntimeState>
  >({});
  const [magiResponses, setMagiResponses] = useState<
    Record<string, MagiResponse>
  >({});

  // ── Derived data ────────────────────────────────────────────────────────

  /** Map of providerId → Provider for quick lookup. */
  const providerMap = providers.reduce<Record<string, (typeof providers)[0]>>(
    (map, p) => {
      map[p.id] = p;
      return map;
    },
    {},
  );

  /** Map of modelId → Model for quick lookup. */
  const modelMap = models.reduce<Record<string, (typeof models)[0]>>(
    (map, m) => {
      map[m.id] = m;
      return map;
    },
    {},
  );

  /** Build MagiData[] for LayoutEngine from store magis + runtime state. */
  const magiData: MagiData[] = magis.map((magi) => {
    const runtimeState = magiRuntimeStates[magi.id] || 'IDLE';
    const response = magiResponses[magi.id];
    let state: MagiState;
    switch (runtimeState) {
      case 'THINKING':
        state = 'THINKING';
        break;
      case 'RESULT':
        state = 'RESULT';
        break;
      case 'ERROR':
        state = 'ERROR';
        break;
      default:
        state = 'IDLE';
    }
    return { magi, response, state };
  });

  /** Flag: at least one MAGI is currently thinking. */
  const isDeliberating = magis.some(
    (m) => magiRuntimeStates[m.id] === 'THINKING',
  );

  /** Build status list for StatusIndicator. */
  const statusList = magis.map((m) => {
    const state = magiRuntimeStates[m.id];
    let status: 'thinking' | 'done' | 'error';
    if (state === 'RESULT') {
      status = 'done';
    } else if (state === 'ERROR') {
      status = 'error';
    } else {
      // IDLE or THINKING (or undefined before first render) → thinking
      status = 'thinking';
    }
    return { name: m.name, status };
  });

  // ── Question submission ─────────────────────────────────────────────────

  const handleSubmit = useCallback(
    async (question: string) => {
      if (!question.trim() || isLoading) return;

      // Validate setup
      if (magis.length === 0) {
        setError(
          'No MAGI cores configured. Add MAGI cores in System Settings.',
        );
        return;
      }
      if (!synthesisConfig) {
        setError(
          'No synthesis model configured. Set one in System Settings.',
        );
        return;
      }

      setError(null);
      setIsLoading(true);
      setAppState('DELIBERATING');
      setConsensusResult(null);

      // Initialise all MAGI states to THINKING
      const thinkingStates: Record<string, MagiRuntimeState> = {};
      magis.forEach((m) => {
        thinkingStates[m.id] = 'THINKING';
      });
      setMagiRuntimeStates(thinkingStates);
      setMagiResponses({});

      try {
        // ── Step 1: Query all MAGIs in parallel ─────────────────────
        const responses = await queryAllMagis(question, magis, providerMap, modelMap);

        // ── Step 2: Update per-MAGI states from responses ──────────
        const newRuntimeStates: Record<string, MagiRuntimeState> = {};
        const newResponses: Record<string, MagiResponse> = {};
        for (const r of responses) {
          newRuntimeStates[r.magiId] =
            r.verdict === 'ERROR' ? 'ERROR' : 'RESULT';
          newResponses[r.magiId] = r;
        }
        setMagiRuntimeStates(newRuntimeStates);
        setMagiResponses(newResponses);

        // ── Step 3: Call synthesis API ─────────────────────────────
        setAppState('SYNTHESIS');
        const synthesisProvider = providers.find(
          (p) => p.id === synthesisConfig.providerId,
        );
        const synthesisModel = modelMap[synthesisConfig.modelId];
        if (!synthesisProvider || !synthesisModel) {
          throw new Error('Synthesis provider or model not found');
        }

        const synthRes = await fetch('/api/synthesis', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            providerConfig: {
              baseUrl: synthesisProvider.baseUrl,
              apiKey: synthesisProvider.apiKey,
            },
            modelId: synthesisModel.modelId,
            magiResponses: responses,
            question,
            ...(synthesisModel.thinkingLevel && { thinkingLevel: synthesisModel.thinkingLevel }),
          }),
        });

        if (!synthRes.ok) {
          const errBody = await synthRes.json().catch(() => ({}));
          throw new Error(
            (errBody as { error?: string }).error || 'Synthesis failed',
          );
        }

        const synthData = (await synthRes.json()) as { finalAnswer: string };

        // ── Step 4: Build and store consensus result ───────────────
        const result = buildConsensusResult(
          question,
          responses,
          synthData.finalAnswer,
        );
        setConsensusResult(result);
        setAppState('RESULT');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unknown error';
        setError(msg);
        setAppState('QUESTIONING');
      } finally {
        setIsLoading(false);
      }
    },
    [
      isLoading,
      magis,
      providerMap,
      modelMap,
      models,
      synthesisConfig,
      providers,
      setIsLoading,
      setConsensusResult,
      setAppState,
      setError,
    ],
  );

  // ── Render ──────────────────────────────────────────────────────────────

  return (
    <>
      <Head>
        <title>MAGI System — Evangelion</title>
        <meta
          name="description"
          content="MAGI Supercomputer — Three AI cores deliberate"
        />
      </Head>

      {/* CRT scanline and screen curve overlays */}
      <div className={styles.scanlines} />
      <div className={styles.screenCurve} />

      <main className="flex min-h-screen flex-col bg-navy-black font-mono">
        {/* ── Header ────────────────────────────────────────────── */}
        <header className="flex items-center justify-between px-4 sm:px-6 py-3 sm:py-4 border-b border-phosphor-blue/10 shrink-0">
          <div>
            <h1
              className={`${styles.glowBlue} text-2xl font-bold tracking-[0.2em] uppercase`}
            >
              MAGI System
            </h1>
            <p className="text-[10px] text-phosphor-blue/40 tracking-[0.15em] uppercase mt-0.5">
              NERV Supercomputer — Three Core Deliberation
            </p>
          </div>
          <button
            onClick={() => setSettingsOpen(true)}
            className="px-3 py-1.5 text-xs font-mono border border-phosphor-blue/40
                       text-phosphor-blue hover:bg-phosphor-blue/10 transition-colors rounded"
          >
            [ System Settings ]
          </button>
        </header>

        {/* ── Main content area ─────────────────────────────────── */}
        <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 gap-8 overflow-auto">
          {/* LayoutEngine with MagiBlocks */}
          <div className="w-full max-w-4xl">
            {magis.length === 0 ? (
              <div className="flex flex-col items-center justify-center min-h-[300px] gap-4">
                <p className="text-phosphor-blue/30 text-sm italic">
                  No MAGI cores configured
                </p>
                <p className="text-phosphor-blue/20 text-[10px] uppercase tracking-wider">
                  Open System Settings to configure providers and MAGI cores
                </p>
              </div>
            ) : (
              <LayoutEngine magis={magiData} />
            )}
          </div>

          {/* Consensus result */}
          {consensusResult && (
            <div className="w-full max-w-2xl">
              <ConsensusPanel consensusResult={consensusResult} />
            </div>
          )}

          {/* Error message */}
          {error && (
            <div className="w-full max-w-2xl border border-crt-red/50 bg-crt-red/5 rounded p-3">
              <p className={`${styles.glowRed} text-crt-red text-xs font-mono`}>
                {error}
              </p>
            </div>
          )}
        </div>

        {/* ── Bottom: question input + status ───────────────────── */}
        <div className="shrink-0 border-t border-phosphor-blue/10 px-4 sm:px-6 py-3 sm:py-4">
          <div className="flex flex-col items-center gap-3 max-w-2xl mx-auto">
            {/* Status indicator shown during deliberation */}
            {isDeliberating && statusList.length > 0 && (
              <StatusIndicator magiStatuses={statusList} />
            )}

            {/* Question input */}
            <QuestionInput onSubmit={handleSubmit} disabled={isLoading} />
          </div>
        </div>
      </main>

      {/* Settings Panel (slide-out) */}
      <SettingsPanel
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
      />
    </>
  );
}
