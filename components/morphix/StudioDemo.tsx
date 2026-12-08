'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type Mode = 'side' | 'swipe' | 'diff' | 'blink' | 'onion';
type Story = 'primary' | 'secondary' | 'danger' | 'loading' | 'disabled';
type Theme = 'light' | 'dark';

const MODES: Mode[] = ['side', 'swipe', 'diff', 'blink', 'onion'];
const STORIES: Story[] = ['primary', 'secondary', 'danger', 'loading', 'disabled'];
// Numbers measured by the Morphix pixel diff on the example catalog (DsButton, light theme).
const CHANGE: Record<Story, number> = { primary: 76.4, secondary: 1.2, danger: 4.3, loading: 0, disabled: 0 };

export interface StudioLabels {
  modes: Record<Mode, string>;
  theme: Record<Theme, string>;
  stories: Record<Story, string>;
  base: string; head: string; button: string;
  modeLabel: string; themeLabel: string; storyLabel: string;
  changedTpl: string; unchanged: string;
  reviewed: string; approve: string; approved: string; opacity: string;
  hint: string; note: string; open: string; openHref: string;
  locale: 'pt' | 'en';
}

interface Props { labels: StudioLabels }

/** One version of the component. `next` is the Head: only stories that changed get the new look. */
function Btn({ story, next, label }: { story: Story; next: boolean; label: string }) {
  const changed = CHANGE[story] > 0;
  const v = next && changed ? 'new' : 'old';
  return (
    <span className="mx-btn" data-story={story} data-v={v} aria-hidden="true">
      {story === 'loading' && <i className="mx-spin" />}
      <span>{label}</span>
    </span>
  );
}

function Layer({ next, story, label }: { next: boolean; story: Story; label: string }) {
  return (
    <div className="mx-layer">
      <Btn story={story} next={next} label={label} />
    </div>
  );
}

export function StudioDemo({ labels }: Props) {
  const [mode, setMode] = useState<Mode>('swipe');
  const [story, setStory] = useState<Story>('primary');
  const [theme, setTheme] = useState<Theme>('dark');
  const [x, setX] = useState(50);
  const [onion, setOnion] = useState(50);
  const [blinkOn, setBlinkOn] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [approved, setApproved] = useState(false);
  const touched = useRef(false);

  // The curtain moves by itself until the visitor takes over (and never for reduced motion).
  useEffect(() => {
    if (mode !== 'swipe' || touched.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      if (touched.current) return;
      setX(50 + Math.sin((now - t0) / 1400) * 32);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [mode]);

  useEffect(() => {
    if (mode !== 'blink') return;
    const id = setInterval(() => setBlinkOn((b) => !b), 800);
    return () => clearInterval(id);
  }, [mode]);

  const onKey = useCallback((e: React.KeyboardEvent) => {
    const i = Number(e.key) - 1;
    if (i >= 0 && i < MODES.length) { setMode(MODES[i]); return; }
    if (e.key === 'r' || e.key === 'R') setReviewed((r) => !r);
  }, []);

  const pct = CHANGE[story];
  const pctText = pct.toLocaleString(labels.locale === 'pt' ? 'pt-BR' : 'en-US', { maximumFractionDigits: 1 }) + '%';
  const pick = (m: Mode) => { setMode(m); if (m === 'swipe') touched.current = false; };

  return (
    <div className="mx-studio" data-theme={theme} onKeyDown={onKey}>
      <div className="mx-bar">
        <div className="mx-tabs mono" role="tablist" aria-label={labels.modeLabel}>
          {MODES.map((m, i) => (
            <button key={m} role="tab" aria-selected={mode === m} className={mode === m ? 'on' : ''} onClick={() => pick(m)}>
              {labels.modes[m]} <kbd>{i + 1}</kbd>
            </button>
          ))}
        </div>
        <div className="mx-tabs mono" role="group" aria-label={labels.themeLabel}>
          {(['light', 'dark'] as Theme[]).map((th) => (
            <button key={th} aria-pressed={theme === th} className={theme === th ? 'on' : ''} onClick={() => setTheme(th)}>{labels.theme[th]}</button>
          ))}
        </div>
      </div>
      <div className="mx-chips mono" role="group" aria-label={labels.storyLabel}>
        {STORIES.map((s) => (
          <button key={s} aria-pressed={story === s} className={story === s ? 'on' : ''} onClick={() => setStory(s)}>
            {labels.stories[s]}
            {CHANGE[s] > 0 && <b>{CHANGE[s].toLocaleString(labels.locale === 'pt' ? 'pt-BR' : 'en-US', { maximumFractionDigits: 1 })}%</b>}
          </button>
        ))}
      </div>

      <div className={`mx-stage mode-${mode}`} tabIndex={0} aria-label={labels.modes[mode]}>
        {mode === 'side' && (
          <>
            <figure className="mx-pane"><figcaption className="mono"><b data-side="base">{labels.base}</b> main</figcaption><Layer next={false} story={story} label={labels.button} /></figure>
            <figure className="mx-pane"><figcaption className="mono"><b data-side="head">{labels.head}</b> feat/button-refresh</figcaption><Layer next story={story} label={labels.button} /></figure>
          </>
        )}
        {mode === 'swipe' && (
          <div className="mx-one" style={{ ['--x' as string]: `${x}%` }}>
            <Layer next={false} story={story} label={labels.button} />
            <div className="mx-top" style={{ clipPath: `inset(0 0 0 ${x}%)` }}><Layer next story={story} label={labels.button} /></div>
            <span className="mx-tag mono" data-side="base">{labels.base}</span>
            <span className="mx-tag r mono" data-side="head">{labels.head}</span>
            <i className="mx-cut" aria-hidden="true"><s /></i>
            <input className="mx-range" type="range" min={0} max={100} value={Math.round(x)} aria-label={labels.modes.swipe}
              onChange={(e) => { touched.current = true; setX(Number(e.target.value)); }}
              onPointerDown={() => { touched.current = true; }} />
          </div>
        )}
        {mode === 'diff' && (
          <div className="mx-one">
            <Layer next={false} story={story} label={labels.button} />
            <div className="mx-top mx-diff"><Layer next story={story} label={labels.button} /></div>
            <span className="mx-tag mono">{labels.modes.diff}</span>
          </div>
        )}
        {mode === 'blink' && (
          <div className="mx-one">
            <Layer next={blinkOn} story={story} label={labels.button} />
            <span className="mx-tag mono" data-side={blinkOn ? 'head' : 'base'}>{blinkOn ? labels.head : labels.base}</span>
          </div>
        )}
        {mode === 'onion' && (
          <div className="mx-one">
            <Layer next={false} story={story} label={labels.button} />
            <div className="mx-top" style={{ opacity: onion / 100 }}><Layer next story={story} label={labels.button} /></div>
            <label className="mx-onion mono">{labels.opacity}
              <input type="range" min={0} max={100} value={onion} onChange={(e) => setOnion(Number(e.target.value))} />
            </label>
          </div>
        )}
      </div>

      <div className="mx-review">
        <span className={`mx-state mono ${pct > 0 ? 'hot' : ''}`}>
          <i />{pct > 0 ? labels.changedTpl.replace('{pct}', pctText) : labels.unchanged}
        </span>
        <span className="mx-actions mono">
          <button aria-pressed={reviewed} className={reviewed ? 'on' : ''} onClick={() => setReviewed((r) => !r)}>{labels.reviewed} <kbd>R</kbd></button>
          <button className={`p ${approved ? 'on' : ''}`} aria-pressed={approved} onClick={() => setApproved((a) => !a)}>
            {approved ? `✓ ${labels.approved}` : labels.approve}
          </button>
        </span>
      </div>
      <p className="mx-note mono">{labels.hint} <a href={labels.openHref} target="_blank" rel="noopener noreferrer">{labels.open} ↗</a></p>
    </div>
  );
}
