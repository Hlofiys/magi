import { useState, useEffect } from 'react';
import type { Magi, Model } from '@/types';
import { useAppStore } from '@/stores/appStore';
import { generateId } from '@/lib/id';
import styles from '@/styles/crt.module.css';

interface MagiFormProps {
  magiToEdit?: Magi | null;
  onCancel: () => void;
  onSaved: () => void;
}

export default function MagiForm({
  magiToEdit,
  onCancel,
  onSaved,
}: MagiFormProps) {
  const models = useAppStore((s) => s.models);
  const providers = useAppStore((s) => s.providers);
  const addMagi = useAppStore((s) => s.addMagi);
  const updateMagi = useAppStore((s) => s.updateMagi);

  const [name, setName] = useState('');
  const [personality, setPersonality] = useState('');
  const [selectedModelId, setSelectedModelId] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (magiToEdit) {
      setName(magiToEdit.name);
      setPersonality(magiToEdit.personality);
      setSelectedModelId(magiToEdit.modelId);
    } else {
      setName('');
      setPersonality('');
      setSelectedModelId('');
    }
  }, [magiToEdit]);

  // Build model options — include the model's display name and its provider
  const modelOptions = models.map((model) => {
    const provider = providers.find((p) => p.id === model.providerId);
    return {
      ...model,
      providerName: provider?.name ?? 'Unknown Provider',
    };
  });

  function validate(): boolean {
    const errs: Record<string, string> = {};

    if (!name.trim()) {
      errs.name = 'MAGI name is required.';
    }
    if (!personality.trim()) {
      errs.personality = 'Personality description is required.';
    }
    if (!selectedModelId) {
      errs.model = 'A model must be selected.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!validate()) return;

    const selectedModel = models.find((m) => m.id === selectedModelId);

    if (magiToEdit) {
      updateMagi(magiToEdit.id, {
        name: name.trim(),
        personality: personality.trim(),
        modelId: selectedModelId,
        providerId: selectedModel?.providerId ?? '',
      });
    } else {
      addMagi({
        id: generateId(),
        name: name.trim(),
        personality: personality.trim(),
        modelId: selectedModelId,
        providerId: selectedModel?.providerId ?? '',
      });
    }

    onSaved();
  }

  const isEditing = !!magiToEdit;

  return (
    <form
      onSubmit={handleSubmit}
      className={`${styles.crtBorder} bg-navy-black border border-phosphor-blue/30 p-4 space-y-4`}
    >
      <h3 className={`${styles.glowBlue} text-sm font-bold uppercase tracking-wider`}>
        {isEditing ? 'Edit MAGI' : 'Configure MAGI'}
      </h3>

      {/* Name */}
      <div>
        <label className="block text-phosphor-blue text-xs font-mono mb-1">
          MAGI Name
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Melchior"
          className="w-full bg-navy-black border border-phosphor-blue/30 rounded px-3 py-2
                     text-phosphor-green font-mono text-sm focus:outline-none focus:border-phosphor-blue
                     placeholder-phosphor-blue/30"
        />
        {errors.name && (
          <p className="text-crt-red text-[10px] font-mono mt-1">{errors.name}</p>
        )}
      </div>

      {/* Personality */}
      <div>
        <label className="block text-phosphor-blue text-xs font-mono mb-1">
          Personality
        </label>
        <textarea
          value={personality}
          onChange={(e) => setPersonality(e.target.value)}
          placeholder="Describe the MAGI's personality and decision-making approach..."
          rows={3}
          className="w-full bg-navy-black border border-phosphor-blue/30 rounded px-3 py-2
                     text-phosphor-green font-mono text-sm focus:outline-none focus:border-phosphor-blue
                     placeholder-phosphor-blue/30 resize-vertical"
        />
        {errors.personality && (
          <p className="text-crt-red text-[10px] font-mono mt-1">{errors.personality}</p>
        )}
      </div>

      {/* Model selection */}
      <div>
        <label className="block text-phosphor-blue text-xs font-mono mb-1">
          Assigned Model
        </label>
        <select
          value={selectedModelId}
          onChange={(e) => setSelectedModelId(e.target.value)}
          className="w-full bg-navy-black border border-phosphor-blue/30 rounded px-3 py-2
                     text-phosphor-green font-mono text-sm focus:outline-none focus:border-phosphor-blue
                     appearance-none"
        >
          <option value="" disabled>
            {models.length === 0
              ? 'No models available — add a provider and model first'
              : 'Select a model...'}
          </option>
          {modelOptions.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name} ({m.providerName})
            </option>
          ))}
        </select>
        {errors.model && (
          <p className="text-crt-red text-[10px] font-mono mt-1">{errors.model}</p>
        )}
      </div>

      {/* Actions */}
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
          {isEditing ? 'Save Changes' : 'Add MAGI'}
        </button>
      </div>
    </form>
  );
}
