import type { Provider } from '@/types';
import styles from '@/styles/crt.module.css';

interface ProviderListProps {
  providers: Provider[];
  onEdit: (provider: Provider) => void;
  onDelete: (id: string) => void;
}

export default function ProviderList({
  providers,
  onEdit,
  onDelete,
}: ProviderListProps) {
  if (providers.length === 0) {
    return (
      <p className="text-phosphor-blue/50 text-xs font-mono italic text-center py-6">
        No providers configured. Add one to get started.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {providers.map((provider) => {
        const hasApiKey = !!provider.apiKey;
        const modelCount = provider.models?.length ?? 0;

        return (
          <div
            key={provider.id}
            className={`${styles.crtBorder} bg-navy-black/80 border border-phosphor-blue/20 p-3`}
          >
            <div className="flex items-start justify-between">
              <div className="min-w-0 flex-1">
                <h4 className="text-phosphor-blue font-mono text-sm font-bold truncate">
                  {provider.name}
                </h4>
                <p className="text-phosphor-green/60 text-xs font-mono truncate mt-0.5">
                  {provider.baseUrl}
                </p>

                {/* Validation status badges */}
                <div className="flex gap-2 mt-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono
                      ${hasApiKey
                        ? 'bg-phosphor-green/10 text-phosphor-green border border-phosphor-green/30'
                        : 'bg-crt-red/10 text-crt-red border border-crt-red/30'
                      }`}
                  >
                    <span
                      className={`inline-block w-1.5 h-1.5 rounded-full ${
                        hasApiKey ? 'bg-phosphor-green' : 'bg-crt-red'
                      }`}
                    />
                    {hasApiKey ? 'API Key Set' : 'No API Key'}
                  </span>

                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono
                      ${modelCount > 0
                        ? 'bg-phosphor-green/10 text-phosphor-green border border-phosphor-green/30'
                        : 'bg-amber/10 text-amber border border-amber/30'
                      }`}
                  >
                    <span
                      className={`inline-block w-1.5 h-1.5 rounded-full ${
                        modelCount > 0 ? 'bg-phosphor-green' : 'bg-amber'
                      }`}
                    />
                    {modelCount > 0 ? `${modelCount} Model${modelCount > 1 ? 's' : ''}` : 'No Models'}
                  </span>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex gap-1 shrink-0 ml-3">
                <button
                  onClick={() => onEdit(provider)}
                  className="px-2 py-1 text-[10px] font-mono border border-amber/30
                             text-amber hover:bg-amber/10 transition-colors rounded"
                >
                  Edit
                </button>
                <button
                  onClick={() => onDelete(provider.id)}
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
  );
}
