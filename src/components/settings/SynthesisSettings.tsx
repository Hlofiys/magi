import { useAppStore } from '@/stores/appStore';
import styles from '@/styles/crt.module.css';

export default function SynthesisSettings() {
  const models = useAppStore((s) => s.models);
  const providers = useAppStore((s) => s.providers);
  const synthesisConfig = useAppStore((s) => s.settings.synthesisConfig);
  const setSynthesisConfig = useAppStore((s) => s.setSynthesisConfig);

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    if (!value) {
      setSynthesisConfig(null);
      return;
    }
    const [providerId, modelId] = value.split('::');
    setSynthesisConfig({ providerId, modelId });
  };

  const currentValue = synthesisConfig
    ? `${synthesisConfig.providerId}::${synthesisConfig.modelId}`
    : '';

  return (
    <div className="space-y-4">
      <h2 className={`${styles.glowBlue} text-base font-bold uppercase tracking-wider`}>
        Synthesis Model
      </h2>
      <p className="text-phosphor-blue/50 text-xs font-mono">
        The synthesis model generates the final consensus answer after all MAGIs have voted.
        It should be a capable model (e.g. GPT-4, Claude, or a strong local model).
      </p>

      {models.length === 0 ? (
        <div className="border border-amber/30 bg-amber/5 rounded p-3">
          <p className="text-amber text-xs font-mono">
            No models registered. Add a provider and register models first.
          </p>
        </div>
      ) : (
        <div>
          <label className="block text-xs font-mono text-phosphor-blue/60 mb-1">
            Select Model for Synthesis
          </label>
          <select
            value={currentValue}
            onChange={handleChange}
            className="w-full bg-navy-black border border-phosphor-blue/20 rounded px-2 py-1.5
                       text-phosphor-blue font-mono text-xs focus:outline-none focus:border-phosphor-blue"
          >
            <option value="">— None selected —</option>
            {providers.map((provider) => (
              <optgroup key={provider.id} label={provider.name}>
                {models
                  .filter((m) => m.providerId === provider.id)
                  .map((model) => (
                    <option key={model.id} value={`${provider.id}::${model.id}`}>
                      {model.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>

          {synthesisConfig ? (
            <div className="mt-2 px-3 py-2 rounded text-xs font-mono border bg-phosphor-green/10 text-phosphor-green border-phosphor-green/30">
              Synthesis model configured.
            </div>
          ) : (
            <div className="mt-2 px-3 py-2 rounded text-xs font-mono border bg-amber/10 text-amber border-amber/30">
              No synthesis model selected. Set one to enable consensus queries.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
