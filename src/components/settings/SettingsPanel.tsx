import { useState } from 'react';
import ProviderSettings from '@/components/providers/ProviderSettings';
import MagiSettings from '@/components/magi/MagiSettings';
import SynthesisSettings from '@/components/settings/SynthesisSettings';
import styles from '@/styles/crt.module.css';

type SettingsTab = 'providers' | 'magis' | 'synthesis';

interface SettingsPanelProps {
  open: boolean;
  onClose: () => void;
}

export default function SettingsPanel({ open, onClose }: SettingsPanelProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('providers');

  if (!open) return null;

  return (
    <>
      {/* Backdrop — subtle fade in */}
      <div
        className="fixed inset-0 bg-black/70 z-40 animate-snap-in"
        onClick={onClose}
      />

      {/* Panel — snap-in from right */}
      <div
        className={`fixed right-0 top-0 h-full w-full max-w-lg z-50
                    bg-navy-black border-l border-phosphor-blue/30
                    flex flex-col ${styles.crtBorder} ${styles.snapIn}`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-phosphor-blue/20 shrink-0">
          <h2 className={`${styles.glowBlue} text-lg font-bold uppercase tracking-wider`}>
            System Settings
          </h2>
          <button
            onClick={onClose}
            className="text-phosphor-blue/60 hover:text-phosphor-blue transition-colors p-1"
            aria-label="Close settings"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"
                 viewBox="0 0 24 24" fill="none" stroke="currentColor"
                 strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-phosphor-blue/20 shrink-0">
          <button
            onClick={() => setActiveTab('providers')}
            className={`flex-1 py-2 text-xs font-mono uppercase tracking-wider transition-colors
              ${
                activeTab === 'providers'
                  ? 'text-phosphor-blue border-b-2 border-phosphor-blue bg-phosphor-blue/5'
                  : 'text-phosphor-blue/40 hover:text-phosphor-blue/70 hover:bg-phosphor-blue/5'
              }`}
          >
            Providers
          </button>
          <button
            onClick={() => setActiveTab('magis')}
            className={`flex-1 py-2 text-xs font-mono uppercase tracking-wider transition-colors
              ${
                activeTab === 'magis'
                  ? 'text-phosphor-blue border-b-2 border-phosphor-blue bg-phosphor-blue/5'
                  : 'text-phosphor-blue/40 hover:text-phosphor-blue/70 hover:bg-phosphor-blue/5'
              }`}
          >
            MAGI
          </button>
          <button
            onClick={() => setActiveTab('synthesis')}
            className={`flex-1 py-2 text-xs font-mono uppercase tracking-wider transition-colors
              ${
                activeTab === 'synthesis'
                  ? 'text-phosphor-blue border-b-2 border-phosphor-blue bg-phosphor-blue/5'
                  : 'text-phosphor-blue/40 hover:text-phosphor-blue/70 hover:bg-phosphor-blue/5'
              }`}
          >
            Synthesis
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {activeTab === 'providers' && <ProviderSettings />}
          {activeTab === 'magis' && <MagiSettings />}
          {activeTab === 'synthesis' && <SynthesisSettings />}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 border-t border-phosphor-blue/20 shrink-0">
          <p className={`${styles.blink} text-[10px] font-mono text-phosphor-blue/40 text-center`}>
            SYSTEM: SETUP
          </p>
        </div>
      </div>
    </>
  );
}
