import { useState, type FormEvent } from 'react';
import styles from '@/styles/crt.module.css';

interface QuestionInputProps {
  onSubmit: (question: string) => void;
  disabled: boolean;
}

/**
 * Monospace text input with Evangelion CRT styling.
 *
 * Provides a text input with placeholder "Enter a yes/no question..."
 * and a SUBMIT button that shows a processing state when disabled.
 */
export default function QuestionInput({ onSubmit, disabled }: QuestionInputProps) {
  const [value, setValue] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSubmit(trimmed);
    setValue('');
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-2 sm:gap-3 w-full max-w-2xl">
      <div className="relative flex-1">
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Enter a yes/no question..."
          disabled={disabled}
          className={`
            w-full px-4 py-3 font-mono text-sm
            bg-navy-black border border-phosphor-blue/40
            text-phosphor-green placeholder:text-phosphor-blue/30
            focus:outline-none focus:border-phosphor-blue
            focus:shadow-[0_0_8px_#00AAFF]
            disabled:opacity-40 disabled:cursor-not-allowed
            transition-none rounded
          `}
        />
      </div>

      <button
        type="submit"
        disabled={disabled || !value.trim()}
        className={`
          px-5 py-3 font-mono text-sm uppercase tracking-wider
          border border-phosphor-green/60 text-phosphor-green
          bg-navy-black rounded
          hover:bg-phosphor-green/10 hover:shadow-[0_0_10px_#00FF41]
          disabled:opacity-30 disabled:cursor-not-allowed
          disabled:hover:bg-transparent disabled:hover:shadow-none
          transition-none
        `}
      >
        {disabled ? (
          <span className="flex items-center gap-2">
            <span className={`inline-block w-2 h-2 rounded-full bg-phosphor-blue ${styles.blink}`} />
            PROCESSING
          </span>
        ) : (
          'SUBMIT'
        )}
      </button>
    </form>
  );
}
