import { useState, useEffect, useCallback } from 'react';
import type { Magi } from '@/types';
import { useAppStore } from '@/stores/appStore';
import { generateId } from '@/lib/id';
import { loadNervMagiPreset } from '@/lib/presets';
import MagiForm from '@/components/magi/MagiForm';
import styles from '@/styles/crt.module.css';

// ─── Custom preset helpers ───────────────────────────────────────────────

const CUSTOM_PRESETS_KEY = 'magi-custom-presets';

interface NamedPreset {
  name: string;
  magis: Magi[];
}

function loadCustomPresets(): NamedPreset[] {
  try {
    const raw = localStorage.getItem(CUSTOM_PRESETS_KEY);
    return raw ? (JSON.parse(raw) as NamedPreset[]) : [];
  } catch {
    return [];
  }
}

function saveCustomPresetToStorage(preset: NamedPreset): void {
  const presets = loadCustomPresets();
  presets.push(preset);
  localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(presets));
}

// ─── Component ───────────────────────────────────────────────────────────

export default function MagiSettings() {
  const magis = useAppStore((s) => s.magis);
  const models = useAppStore((s) => s.models);
  const addMagi = useAppStore((s) => s.addMagi);
  const updateMagi = useAppStore((s) => s.updateMagi);
  const deleteMagi = useAppStore((s) => s.deleteMagi);

  const [showForm, setShowForm] = useState(false);
  const [editingMagi, setEditingMagi] = useState<Magi | null>(null);
  const [customPresets, setCustomPresets] = useState<NamedPreset[]>([]);
  const [presetName, setPresetName] = useState('');
  const [showSavePreset, setShowSavePreset] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState('');

  // Refresh custom presets list from localStorage
  const refreshPresets = useCallback(() => {
    setCustomPresets(loadCustomPresets());
  }, []);

  useEffect(() => {
    refreshPresets();
  }, [refreshPresets]);

  // ── CRUD handlers ──────────────────────────────────────────────────────

  function handleAdd() {
    setEditingMagi(null);
    setShowForm(true);
  }

  function handleEdit(magi: Magi) {
    setEditingMagi(magi);
    setShowForm(true);
  }

  function handleDelete(id: string) {
    const magi = magis.find((m) => m.id === id);
    if (window.confirm(`Delete MAGI "${magi?.name ?? id}"?`)) {
      deleteMagi(id);
    }
  }

  function handleFormSaved() {
    setShowForm(false);
    setEditingMagi(null);
  }

  function handleCancel() {
    setShowForm(false);
    setEditingMagi(null);
  }

  // ── Preset handlers ────────────────────────────────────────────────────

  function handleLoadNerv() {
    const preset = loadNervMagiPreset();
    for (const magi of preset) {
      addMagi({
        ...magi,
        providerId: '',
        modelId: '',
      });
    }
  }

  function handleLoadCustom() {
    if (!selectedPreset) return;
    const preset = customPresets.find((p) => p.name === selectedPreset);
    if (!preset) return;

    // Ask before clearing existing magis
    if (magis.length > 0) {
      if (!window.confirm('This will replace all existing MAGI configurations. Continue?')) {
        return;
      }
      // Delete existing magis
      for (const m of magis) {
        deleteMagi(m.id);
      }
    }

    for (const magi of preset.magis) {
      addMagi({ ...magi, id: generateId() });
    }
  }

  function handleSaveCustom() {
    const name = presetName.trim();
    if (!name) return;
    if (magis.length === 0) {
      alert('No MAGI configured to save.');
      return;
    }

    saveCustomPresetToStorage({
      name,
      magis: magis.map((m) => ({ ...m })),
    });

    setPresetName('');
    setShowSavePreset(false);
    refreshPresets();
  }

  function handleDeleteCustomPreset(presetNameToDelete: string) {
    if (!window.confirm(`Delete preset "${presetNameToDelete}"?`)) return;
    const updated = customPresets.filter((p) => p.name !== presetNameToDelete);
    localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(updated));
    refreshPresets();
    if (selectedPreset === presetNameToDelete) {
      setSelectedPreset('');
    }
  }

  // ── Validation ─────────────────────────────────────────────────────────

  function getMagiValidity(magi: Magi): { valid: boolean; reason: string } {
    if (!magi.modelId) {
      return { valid: false, reason: 'No model assigned' };
    }
    const modelExists = models.some((m) => m.id === magi.modelId);
    if (!modelExists) {
      return { valid: false, reason: 'Assigned model not found' };
    }
    if (!magi.providerId) {
      return { valid: false, reason: 'No provider assigned' };
    }
    return { valid: true, reason: '' };
  }

  const allMagisValid = magis.length > 0 && magis.every((m) => getMagiValidity(m).valid);

  // ── Render ─────────────────────────────────────────────────────────────

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className={`${styles.glowBlue} text-base font-bold uppercase tracking-wider`}>
          MAGI Configuration
        </h2>
        {!showForm && (
          <button
            onClick={handleAdd}
            className="px-3 py-1 text-xs font-mono bg-phosphor-blue/20 border border-phosphor-blue
                       text-phosphor-blue hover:bg-phosphor-blue/30 transition-colors rounded"
          >
            + Add MAGI
          </button>
        )}
      </div>

      {/* Validation status summary */}
      {magis.length > 0 && (
        <div
          className={`px-3 py-2 rounded text-xs font-mono border ${
            allMagisValid
              ? 'bg-phosphor-green/10 text-phosphor-green border-phosphor-green/30'
              : 'bg-amber/10 text-amber border-amber/30'
          }`}
        >
          {allMagisValid
            ? 'All MAGI are properly configured and ready.'
            : 'Some MAGI have missing or invalid model assignments.'}
        </div>
      )}

      {/* MAGI form */}
      {showForm && (
        <MagiForm
          magiToEdit={editingMagi}
          onCancel={handleCancel}
          onSaved={handleFormSaved}
        />
      )}

      {/* MAGI list */}
      {magis.length === 0 && !showForm && (
        <p className="text-phosphor-blue/50 text-xs font-mono italic text-center py-6">
          No MAGI cores configured. Add one or load a preset.
        </p>
      )}

      <div className="space-y-2">
        {magis.map((magi) => {
          const validity = getMagiValidity(magi);
          const model = models.find((m) => m.id === magi.modelId);

          return (
            <div
              key={magi.id}
              className={`${styles.crtBorder} bg-navy-black/80 border border-phosphor-blue/20 p-3`}
            >
              <div className="flex items-start justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h4 className="text-phosphor-blue font-mono text-sm font-bold">
                      {magi.name}
                    </h4>
                    {!validity.valid && (
                      <span
                        className="inline-block px-1.5 py-0.5 rounded text-[9px] font-mono
                                   bg-amber/10 text-amber border border-amber/30"
                        title={validity.reason}
                      >
                        ⚠
                      </span>
                    )}
                  </div>
                  {model && (
                    <p className="text-phosphor-green/60 text-[10px] font-mono mt-0.5">
                      Model: {model.name}
                    </p>
                  )}
                  <p className="text-phosphor-blue/40 text-[10px] font-mono mt-1 line-clamp-2">
                    {magi.personality}
                  </p>
                  {!validity.valid && (
                    <p className="text-amber/70 text-[10px] font-mono mt-1">
                      {validity.reason}
                    </p>
                  )}
                </div>

                <div className="flex gap-1 shrink-0 ml-3">
                  <button
                    onClick={() => handleEdit(magi)}
                    className="px-2 py-1 text-[10px] font-mono border border-amber/30
                               text-amber hover:bg-amber/10 transition-colors rounded"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(magi.id)}
                    className="px-2 py-1 text-[10px] font-mono border border-crt-red/30
                               text-crt-red hover:bg-crt-red/10 transition-colors rounded"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Presets section ─────────────────────────────────────────────── */}
      <div className={`${styles.crtBorder} border border-phosphor-blue/20 p-4 space-y-3`}>
        <h3 className={`${styles.glowGreen} text-xs font-bold uppercase tracking-wider`}>
          Presets
        </h3>

        {/* Load NERV preset */}
        <button
          onClick={handleLoadNerv}
          className="w-full px-3 py-2 text-xs font-mono bg-phosphor-green/10 border border-phosphor-green/30
                     text-phosphor-green hover:bg-phosphor-green/20 transition-colors rounded text-left"
        >
          Load NERV MAGI — Melchior, Balthasar, Casper
        </button>

        {/* Save custom preset */}
        <div>
          {showSavePreset ? (
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={presetName}
                onChange={(e) => setPresetName(e.target.value)}
                placeholder="Preset name..."
                className="flex-1 bg-navy-black border border-phosphor-blue/20 rounded px-2 py-1
                           text-phosphor-green font-mono text-xs focus:outline-none focus:border-phosphor-blue
                           placeholder-phosphor-blue/20"
              />
              <button
                onClick={handleSaveCustom}
                className="px-2 py-1 text-[10px] font-mono bg-phosphor-green/20 border border-phosphor-green
                           text-phosphor-green hover:bg-phosphor-green/30 transition-colors rounded"
              >
                Save
              </button>
              <button
                onClick={() => setShowSavePreset(false)}
                className="px-2 py-1 text-[10px] font-mono border border-phosphor-blue/20
                           text-phosphor-blue/60 hover:text-phosphor-blue transition-colors rounded"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setShowSavePreset(true)}
              className="w-full px-3 py-2 text-xs font-mono bg-amber/10 border border-amber/30
                         text-amber hover:bg-amber/20 transition-colors rounded text-left"
            >
              Save Current MAGI Config as Preset
            </button>
          )}
        </div>

        {/* Load custom preset */}
        {customPresets.length > 0 && (
          <div>
            <label className="block text-xs font-mono text-phosphor-blue/60 mb-1">
              Load Custom Preset
            </label>
            <div className="flex gap-2">
              <select
                value={selectedPreset}
                onChange={(e) => setSelectedPreset(e.target.value)}
                className="flex-1 bg-navy-black border border-phosphor-blue/20 rounded px-2 py-1
                           text-phosphor-green font-mono text-xs focus:outline-none focus:border-phosphor-blue"
              >
                <option value="">Select a preset...</option>
                {customPresets.map((p) => (
                  <option key={p.name} value={p.name}>
                    {p.name} ({p.magis.length} MAGI)
                  </option>
                ))}
              </select>
              <button
                onClick={handleLoadCustom}
                disabled={!selectedPreset}
                className="px-2 py-1 text-[10px] font-mono bg-phosphor-blue/20 border border-phosphor-blue
                           text-phosphor-blue hover:bg-phosphor-blue/30 transition-colors rounded
                           disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Load
              </button>
              <button
                onClick={() => selectedPreset && handleDeleteCustomPreset(selectedPreset)}
                disabled={!selectedPreset}
                className="px-2 py-1 text-[10px] font-mono border border-crt-red/30
                           text-crt-red hover:bg-crt-red/10 transition-colors rounded
                           disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Delete
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
