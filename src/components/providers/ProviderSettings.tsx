import { useState } from 'react';
import type { Provider, Model } from '@/types';
import { useAppStore } from '@/stores/appStore';
import { generateId } from '@/lib/id';
import ProviderForm from '@/components/providers/ProviderForm';
import ProviderList from '@/components/providers/ProviderList';
import styles from '@/styles/crt.module.css';

interface ModelFormState {
  providerId: string;
  name: string;
  modelId: string;
  thinkingLevel?: 'low' | 'medium' | 'high';
}

const emptyModelForm = (providerId: string): ModelFormState => ({
  providerId,
  name: '',
  modelId: '',
  thinkingLevel: 'medium',
});

export default function ProviderSettings() {
  const providers = useAppStore((s) => s.providers);
  const models = useAppStore((s) => s.models);
  const deleteProvider = useAppStore((s) => s.deleteProvider);
  const addModel = useAppStore((s) => s.addModel);
  const deleteModel = useAppStore((s) => s.deleteModel);

  const [showForm, setShowForm] = useState(false);
  const [editingProvider, setEditingProvider] = useState<Provider | null>(null);
  const [addingModelFor, setAddingModelFor] = useState<string | null>(null);
  const [modelForm, setModelForm] = useState<ModelFormState>(emptyModelForm(''));
  const [modelError, setModelError] = useState('');
  const [fetchError, setFetchError] = useState('');
  const [fetchWarning, setFetchWarning] = useState('');
  const [isFetching, setIsFetching] = useState(false);

  // ── Provider handlers ──────────────────────────────────────────────────

  function handleAdd() {
    setEditingProvider(null);
    setShowForm(true);
  }

  function handleEdit(provider: Provider) {
    setEditingProvider(provider);
    setShowForm(true);
  }

  function handleDelete(id: string) {
    if (window.confirm('Delete this provider and all its models?')) {
      deleteProvider(id);
    }
  }

  function handleFormSaved() {
    setShowForm(false);
    setEditingProvider(null);
  }

  function handleCancel() {
    setShowForm(false);
    setEditingProvider(null);
  }

  // ── Model handlers ─────────────────────────────────────────────────────

  function openModelForm(providerId: string) {
    setModelForm(emptyModelForm(providerId));
    setModelError('');
    setAddingModelFor(providerId);
  }

  function closeModelForm() {
    setAddingModelFor(null);
    setModelForm(emptyModelForm(''));
    setModelError('');
  }

  function handleAddModel(e: React.FormEvent) {
    e.preventDefault();
    setModelError('');

    if (!modelForm.name.trim()) {
      setModelError('Model name is required.');
      return;
    }
    if (!modelForm.modelId.trim()) {
      setModelError('Model ID is required.');
      return;
    }

    addModel({
      id: generateId(),
      name: modelForm.name.trim() || modelForm.modelId.trim(),
      modelId: modelForm.modelId.trim(),
      providerId: modelForm.providerId,
      thinkingLevel: modelForm.thinkingLevel,
    });

    closeModelForm();
  }

  function handleDeleteModel(modelId: string) {
    if (window.confirm('Delete this model? MAGI using it will be unassigned.')) {
      deleteModel(modelId);
    }
  }

  // ── Fetch models from provider API ─────────────────────────────────────

  async function handleFetchModels(providerId: string) {
    const provider = providers.find((p) => p.id === providerId);
    if (!provider) return;

    setFetchError('');
    setFetchWarning('');
    setIsFetching(true);

    try {
      const baseUrl = provider.baseUrl.replace(/\/+$/, '');
      const url = `${baseUrl}/models`;

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${provider.apiKey ?? ''}`,
        },
      });

      if (!response.ok) {
        setFetchError(`Failed to fetch models: ${response.status} ${response.statusText}`);
        return;
      }

      const body = await response.json();

      if (!body.data || !Array.isArray(body.data) || body.data.length === 0) {
        setFetchWarning('No models found or invalid response from provider.');
        return;
      }

      for (const entry of body.data) {
        const modelId = String(entry.id ?? '');
        if (!modelId) continue;
        addModel({
          id: generateId(),
          name: entry.title ?? modelId,
          modelId,
          providerId,
        });
      }
    } catch (err) {
      setFetchError(`Failed to fetch models: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setIsFetching(false);
    }
  }

  // ── Render ─────────────────────────────────────────────────────────────

  const providerModels = (providerId: string) =>
    models.filter((m) => m.providerId === providerId);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className={`${styles.glowBlue} text-base font-bold uppercase tracking-wider`}>
          LLM Providers
        </h2>
        {!showForm && (
          <button
            onClick={handleAdd}
            className="px-3 py-1 text-xs font-mono bg-phosphor-blue/20 border border-phosphor-blue
                       text-phosphor-blue hover:bg-phosphor-blue/30 transition-colors rounded"
          >
            + Add Provider
          </button>
        )}
      </div>

      {/* Provider form */}
      {showForm && (
        <ProviderForm
          providerToEdit={editingProvider}
          onCancel={handleCancel}
          onSaved={handleFormSaved}
        />
      )}

      {/* Provider list with models */}
      <ProviderList
        providers={providers}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      {/* Models per provider */}
      {providers.map((provider) => {
        const pModels = providerModels(provider.id);
        const isAdding = addingModelFor === provider.id;

        return (
          <div key={`models-${provider.id}`} className="ml-4 border-l border-phosphor-blue/20 pl-4 space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-phosphor-blue/50 uppercase tracking-wider">
                Models — {provider.name}
              </span>
              <button
                onClick={() => openModelForm(provider.id)}
                className="px-2 py-0.5 text-[10px] font-mono border border-phosphor-blue/20
                           text-phosphor-blue/70 hover:text-phosphor-blue hover:border-phosphor-blue/50
                           transition-colors rounded"
              >
                + Add Model
              </button>
              <button
                onClick={() => handleFetchModels(provider.id)}
                disabled={isFetching}
                className={`px-2 py-0.5 text-[10px] font-mono border rounded transition-colors ${
                  isFetching
                    ? 'border-phosphor-green/10 text-phosphor-green/30 cursor-not-allowed'
                    : 'border-phosphor-green/20 text-phosphor-green/70 hover:text-phosphor-green hover:border-phosphor-green/50'
                }`}
              >
                {isFetching ? 'Fetching…' : 'Fetch Models'}
              </button>
            </div>

            {/* Add model form */}
            {isAdding && (
              <form
                onSubmit={handleAddModel}
                className="flex items-end gap-2 flex-wrap"
              >
                <div className="flex-1 min-w-[140px]">
                  <label className="block text-[10px] font-mono text-phosphor-blue/50 mb-0.5">
                    Model Name
                  </label>
                  <input
                    type="text"
                    value={modelForm.name}
                    onChange={(e) =>
                      setModelForm((f) => ({ ...f, name: e.target.value }))
                    }
                    placeholder="e.g. GPT-4"
                    className="w-full bg-navy-black border border-phosphor-blue/20 rounded px-2 py-1
                               text-phosphor-green font-mono text-xs focus:outline-none focus:border-phosphor-blue
                               placeholder-phosphor-blue/20"
                  />
                </div>
                <div className="flex-1 min-w-[140px]">
                  <label className="block text-[10px] font-mono text-phosphor-blue/50 mb-0.5">
                    Model ID
                  </label>
                  <input
                    type="text"
                    value={modelForm.modelId}
                    onChange={(e) =>
                      setModelForm((f) => ({ ...f, modelId: e.target.value }))
                    }
                    placeholder="e.g. gpt-4"
                    className="w-full bg-navy-black border border-phosphor-blue/20 rounded px-2 py-1
                               text-phosphor-green font-mono text-xs focus:outline-none focus:border-phosphor-blue
                               placeholder-phosphor-blue/20"
                  />
                </div>
                <div className="flex-1 min-w-[100px]">
                  <label className="block text-[10px] font-mono text-phosphor-blue/50 mb-0.5">
                    Thinking Level
                  </label>
                  <select
                    value={modelForm.thinkingLevel ?? 'medium'}
                    onChange={(e) =>
                      setModelForm((f) => ({
                        ...f,
                        thinkingLevel: e.target.value as 'low' | 'medium' | 'high',
                      }))
                    }
                    className="w-full bg-navy-black border border-phosphor-blue/20 rounded px-2 py-1
                               text-phosphor-green font-mono text-xs focus:outline-none focus:border-phosphor-blue"
                  >
                    <option value="low">low</option>
                    <option value="medium">medium</option>
                    <option value="high">high</option>
                  </select>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={closeModelForm}
                    className="px-2 py-1 text-[10px] font-mono border border-phosphor-blue/20
                               text-phosphor-blue/60 hover:text-phosphor-blue transition-colors rounded"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-2 py-1 text-[10px] font-mono bg-phosphor-blue/20 border border-phosphor-blue
                               text-phosphor-blue hover:bg-phosphor-blue/30 transition-colors rounded"
                  >
                    Add
                  </button>
                </div>
                {modelError && (
                  <p className="w-full text-crt-red text-[10px] font-mono">{modelError}</p>
                )}
              </form>
            )}

            {/* Model list */}
            {pModels.length === 0 && !isAdding && (
              <p className="text-phosphor-blue/30 text-[10px] font-mono italic">
                No models registered for this provider.
              </p>
            )}
            {pModels.map((model) => (
              <div
                key={model.id}
                className="flex items-center justify-between py-1 border-b border-phosphor-blue/10 last:border-0"
              >
                <span className="text-phosphor-green font-mono text-xs">
                  {model.name}
                  {model.thinkingLevel && (
                    <span className="text-phosphor-blue/50 ml-1">({model.thinkingLevel})</span>
                  )}
                </span>
                <button
                  onClick={() => handleDeleteModel(model.id)}
                  className="px-2 py-0.5 text-[10px] font-mono text-crt-red/60
                             hover:text-crt-red transition-colors"
                >
                  Delete
                </button>
              </div>
            ))}

            {/* Fetch error / warning */}
            {fetchError && (
              <p className="text-crt-red text-[10px] font-mono">{fetchError}</p>
            )}
            {fetchWarning && (
              <p className="text-yellow-400/80 text-[10px] font-mono">{fetchWarning}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
