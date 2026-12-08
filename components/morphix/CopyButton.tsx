'use client';

import { useState } from 'react';

interface CopyButtonProps {
  text: string;
  label: string;
  done: string;
}

/** Copies a snippet to the clipboard and confirms for a moment. */
export function CopyButton({ text, label, done }: CopyButtonProps) {
  const [ok, setOk] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setOk(true);
      setTimeout(() => setOk(false), 1600);
    } catch { /* clipboard blocked: nothing to confirm */ }
  };
  return (
    <button type="button" className="code-copy mono" onClick={copy} aria-live="polite">
      {ok ? `✓ ${done}` : label}
    </button>
  );
}
