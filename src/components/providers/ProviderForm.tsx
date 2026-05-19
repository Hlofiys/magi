import { useState, useEffect } from 'react';
import type { Provider } from '@/types';
import { useAppStore } from '@/stores/appStore';
import SecureInput from '@/components/ui/SecureInput';
import styles from '@/styles/crt.module.css';
import { generateId } from '@/lib/id';

interface ProviderFormProps {
  providerToEdit?: Provider | null;
  onCancel: () => void;
  onSaved: () => void;
}

export default function ProviderForm({
  providerToEdit,
  onCancel,
  onSaved,
}: ProviderFormProps) {
  const addProvider = useAppStore((s) => s.addProvider);
  const updateProvider = useAppStore((s) => s.updateProvider);

  const [name, setName] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (providerToEdit) {
      setName(providerToEdit.name);
      setBaseUrl(providerToEdit.baseUrl);
      setApiKey(providerToEdit.apiKey ?? '');
    } else {
      setName('');
      setBaseUrl('');
      setApiKey('');
    }
  }, [providerToEdit]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Provider name is required.');
      return;
    }
    if (!baseUrl.trim()) {
      setError('Base URL is required.');
      return;
    }

    if (providerToEdit) {
      updateProvider(providerToEdit.id, {
        name: name.trim(),
        baseUrl: baseUrl.trim(),
        apiKey: apiKey || undefined,
      });
    } else {
      addProvider({
        id: generateId(),
        name: name.trim(),
        baseUrl: baseUrl.trim(),
        apiKey: apiKey || undefined,
        models: [],
      });
    }

    onSaved();
  }

  const isEditing = !!providerToEdit;

  return (
    <form
      onSubmit={handleSubmit}
      className={`${styles.crtBorder} bg-navy-black border border-phosphor-blue/30 p-4 space-y-4`}
    >
      <h3 className={`${styles.glowBlue} text-sm font-bold uppercase tracking-wider`}>
        {isEditing ? 'Edit Provider' : 'Add Provider'}
      </h3>

      {error && (
        <p className="text-crt-red text-xs font-mono">{error}</p>
      )}

      <div>
        <label className="block text-phosphor-blue text-xs font-mono mb-1">
          Provider Name
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. OpenAI"
          className="w-full bg-navy-black border border-phosphor-blue/30 rounded px-3 py-2
                     text-phosphor-green font-mono text-sm focus:outline-none focus:border-phosphor-blue
                     placeholder-phosphor-blue/30"
        />
      </div>

      <div>
        <label className="block text-phosphor-blue text-xs font-mono mb-1">
          Base URL
        </label>
        <input
          type="text"
          value={baseUrl}
          onChange={(e) => setBaseUrl(e.target.value)}
          placeholder="https://api.openai.com/v1"
          className="w-full bg-navy-black border border-phosphor-blue/30 rounded px-3 py-2
                     text-phosphor-green font-mono text-sm focus:outline-none focus:border-phosphor-blue
                     placeholder-phosphor-blue/30"
        />
      </div>

      <div>
        <label className="block text-phosphor-blue text-xs font-mono mb-1">
          API Key
        </label>
        <SecureInput
          value={apiKey}
          onChange={setApiKey}
          placeholder="sk-..."
        />
      </div>

      <div className="flex gap-3 justify-end pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-1.5 text-xs font-mono border border-phosphor-blue/30
                     text-phosphor-blue hover:bg-phosphor-blue/10 transition-colors rounded"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-4 py-1.5 text-xs font-mono bg-phosphor-blue/20 border border-phosphor-blue
                     text-phosphor-blue hover:bg-phosphor-blue/30 transition-colors rounded"
        >
          {isEditing ? 'Save Changes' : 'Add Provider'}
        </button>
      </div>
    </form>
  );
}
