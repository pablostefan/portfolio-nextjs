'use client';

interface ThemeToggleProps {
  label: string;
  lightLabel: string;
  darkLabel: string;
  storageKey: string;
}

/** Light/dark switch. The 3D scene follows `data-theme` on <html> on its own. */
export function ThemeToggle({ label, lightLabel, darkLabel, storageKey }: ThemeToggleProps) {
  const toggle = () => {
    const root = document.documentElement;
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem(storageKey, next); } catch { /* private mode */ }
  };

  return (
    <button type="button" className="tt mono" onClick={toggle} aria-label={label}>
      <i aria-hidden="true" />
      <span className="l">{lightLabel}</span>
      <span className="d">{darkLabel}</span>
    </button>
  );
}
