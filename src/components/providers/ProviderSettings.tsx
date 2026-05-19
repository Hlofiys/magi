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
}

const emptyModelForm = (providerId: string): ModelFormState => ({
  providerId,
  name: '',
  modelId: '',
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
      providerId: modelForm.providerId,
    });

    closeModelForm();
  }

  function handleDeleteModel(modelId: string) {
    if (window.confirm('Delete this model? MAGI using it will be unassigned.')) {
      deleteModel(modelId);
    }
  }

  // ── Mock fetch models ──────────────────────────────────────────────────

  async function handleFetchModels(providerId: string) {
    const provider = providers.find((p) => p.id === providerId);
    if (!provider) return;

    // Mock response — in production this would call the provider's /models endpoint
    const mockModels = [
      { id: generateId(), name: 'gpt-4', providerId },
      { id: generateId(), name: 'gpt-3.5-turbo', providerId },
      { id: generateId(), name: 'gpt-4-turbo', providerId },
    ];

    // Simulate network delay
    // In a real implementation, you'd use fetch() with the provider's baseUrl + /models
    // and pass the API key in the Authorization header.

    // Add mock models (in production, replace with fetched data)
    for (const model of mockModels) {
      addModel(model);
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
                className="px-2 py-0.5 text-[10px] font-mono border border-phosphor-green/20
                           text-phosphor-green/70 hover:text-phosphor-green hover:border-phosphor-green/50
                           transition-colors rounded"
              >
                Fetch Models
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
                <span className="text-phosphor-green font-mono text-xs">{model.name}</span>
                <button
                  onClick={() => handleDeleteModel(model.id)}
                  className="px-2 py-0.5 text-[10px] font-mono text-crt-red/60
                             hover:text-crt-red transition-colors"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
