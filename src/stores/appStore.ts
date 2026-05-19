import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type {
  Provider,
  Model,
  Magi,
  SynthesisConfig,
  ConsensusResult,
  AppState,
} from '@/types';
import { encrypt, decrypt } from '@/lib/encryption';

// ─── Settings slice ───────────────────────────────────────────────────────

interface MagiSettings {
  synthesisConfig: SynthesisConfig | null;
}

// ─── Store shape ──────────────────────────────────────────────────────────

interface AppStoreState {
  providers: Provider[];
  models: Model[];
  magis: Magi[];
  settings: MagiSettings;
  currentQuestion: string;
  consensusResult: ConsensusResult | null;
  isLoading: boolean;
  error: string | null;
  appState: AppState;
}

interface AppStoreActions {
  addProvider: (provider: Provider) => void;
  updateProvider: (id: string, data: Partial<Provider>) => void;
  deleteProvider: (id: string) => void;
  addModel: (model: Model) => void;
  deleteModel: (id: string) => void;
  addMagi: (magi: Magi) => void;
  updateMagi: (id: string, data: Partial<Magi>) => void;
  deleteMagi: (id: string) => void;
  setSynthesisConfig: (config: SynthesisConfig | null) => void;
  setCurrentQuestion: (question: string) => void;
  setConsensusResult: (result: ConsensusResult | null) => void;
  setIsLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setAppState: (state: AppState) => void;
  resetState: () => void;
}

type AppStore = AppStoreState & AppStoreActions;

// ─── Initial state ────────────────────────────────────────────────────────

const initialState: AppStoreState = {
  providers: [],
  models: [],
  magis: [],
  settings: {
    synthesisConfig: null,
  },
  currentQuestion: '',
  consensusResult: null,
  isLoading: false,
  error: null,
  appState: 'SETUP',
};

// ─── Encrypted storage adapter for zustand persist ──────────────────────
// The entire serialised state is encrypted before writing to localStorage
// and decrypted on read.  This protects API keys stored in Provider.apiKey.

function createEncryptedStorage() {
  return {
    getItem: async (name: string): Promise<string | null> => {
      const raw = localStorage.getItem(name);
      if (raw === null) return null;

      try {
        // Attempt to decrypt (assumes value was encrypted by us)
        return await decrypt(raw);
      } catch {
        // If decryption fails the value may be from an earlier unencrypted
        // version of the store.  Return as-is so the persist middleware can
        // still rehydrate state.
        return raw;
      }
    },
    setItem: async (name: string, value: string): Promise<void> => {
      const encrypted = await encrypt(value);
      localStorage.setItem(name, encrypted);
    },
    removeItem: async (name: string): Promise<void> => {
      localStorage.removeItem(name);
    },
  };
}

// ─── Store ────────────────────────────────────────────────────────────────

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      ...initialState,

      // ── Provider actions ────────────────────────────────────────────────

      addProvider: (provider) =>
        set((state) => ({ providers: [...state.providers, provider] })),

      updateProvider: (id, data) =>
        set((state) => ({
          providers: state.providers.map((p) =>
            p.id === id ? { ...p, ...data } : p,
          ),
        })),

      deleteProvider: (id) =>
        set((state) => ({
          providers: state.providers.filter((p) => p.id !== id),
          // Cascade: remove models belonging to this provider
          models: state.models.filter((m) => m.providerId !== id),
          // Unassign magis that used this provider
          magis: state.magis.map((m) =>
            m.providerId === id
              ? { ...m, providerId: '', modelId: '' }
              : m,
          ),
        })),

      // ── Model actions ───────────────────────────────────────────────────

      addModel: (model) =>
        set((state) => ({ models: [...state.models, model] })),

      deleteModel: (id) =>
        set((state) => ({
          models: state.models.filter((m) => m.id !== id),
          // Unassign magis that used this model
          magis: state.magis.map((m) =>
            m.modelId === id ? { ...m, modelId: '' } : m,
          ),
        })),

      // ── MAGI actions ────────────────────────────────────────────────────

      addMagi: (magi) =>
        set((state) => ({ magis: [...state.magis, magi] })),

      updateMagi: (id, data) =>
        set((state) => ({
          magis: state.magis.map((m) =>
            m.id === id ? { ...m, ...data } : m,
          ),
        })),

      deleteMagi: (id) =>
        set((state) => ({
          magis: state.magis.filter((m) => m.id !== id),
        })),

      // ── Settings ────────────────────────────────────────────────────────

      setSynthesisConfig: (config) =>
        set((state) => ({
          settings: { ...state.settings, synthesisConfig: config },
        })),

      // ── Question / results ──────────────────────────────────────────────

      setCurrentQuestion: (question) => set({ currentQuestion: question }),

      setConsensusResult: (result) => set({ consensusResult: result }),

      // ── UI state ────────────────────────────────────────────────────────

      setIsLoading: (loading) => set({ isLoading: loading }),

      setError: (error) => set({ error }),

      setAppState: (appState) => set({ appState }),

      // ── Reset ───────────────────────────────────────────────────────────

      resetState: () => set(initialState),
    }),
    {
      name: 'magi-app-storage',
      storage: createJSONStorage(() => createEncryptedStorage()),
    },
  ),
);
