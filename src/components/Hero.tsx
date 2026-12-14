import { useEffect, useRef, type CSSProperties } from 'react';
import { PROFILE, t } from '../content';
import { CharSpot } from '../fx';
import type { Lang } from '../types';

const d = (s: number) => ({ ['--d' as string]: `${s}s` }) as CSSProperties;

// His own colours, shown the way a designer hands over a palette.
const SWATCHES = [
  { hex: '#FBC344', name: 'flame' },
  { hex: '#E5433A', name: 'ember' },
  { hex: '#952F3C', name: 'blood' },
  { hex: '#5B4B8A', name: 'hood' },
  { hex: '#F7EFE1', name: 'bone' },
];

// A viewer's timecode that keeps running: hours, minutes, seconds, frames at 24 a second.
function Timecode() {
  const el = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const t0 = performance.now();
    const p = (n: number) => String(n).padStart(2, '0');
    const tick = () => {
      const f = Math.floor(((performance.now() - t0) / 1000) * 24);
      if (el.current) el.current.textContent = `${p(Math.floor(f / 86400))}:${p(Math.floor(f / 1440) % 60)}:${p(Math.floor(f / 24) % 60)}:${p(f % 24)}`;
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(tick, 1000 / 12);
    return () => clearInterval(id);
  }, []);
  return (
    <span ref={el} dir="ltr" className="tabular-nums">
      00:00:00:00
    </span>
  );
}

// The first screen is one frame out of an editor's viewer, and he is the subject: far too big for it,
// so his flame breaks out of the top. Behind him a disc in the flame's colours; round him
// the viewer's own furniture (recording light, timecode, safe-frame corners) and his palette.
export function Hero({ lang, onToggleLang, say }: { lang: Lang; onToggleLang: () => void; say: string | null }) {
  const s = t(lang);

  return (
    <section id="top" className="relative flex min-h-[calc(100svh-var(--dock))] flex-col overflow-x-clip border-b-2 border-line">
      <div aria-hidden className="halftone pointer-events-none absolute inset-0 -z-10 opacity-60 [mask-image:radial-gradient(ellipse_at_50%_60%,#000_0%,transparent_70%)]" />

      <header className="wrap relative z-30 flex h-(--bar) shrink-0 items-center justify-between gap-4">
        <a href="#top" className="flex items-center gap-2.5" dir="ltr" aria-label="Anes">
          <img src="/skull-logo.png" alt="" className="h-9 w-auto" />
          <span className="text-sm font-medium text-ash">{PROFILE.handle}</span>
        </a>
        <p className="hidden items-center gap-2.5 text-sm font-medium text-ash sm:flex" aria-hidden>
          <span className="rec-dot" />
          <span dir="ltr">REC</span>
          <Timecode />
        </p>
        <button onClick={onToggleLang} className="btn btn-ghost px-4 py-1.5 text-sm" lang={lang === 'ar' ? 'en' : 'ar'}>
          {lang === 'ar' ? 'English' : 'عربي'}
        </button>
      </header>

      <div className="wrap flex flex-1 flex-col pb-5 lg:pb-6">
        <div className="frame">
          {/* what is behind him; clipped to the frame, while he is not */}
          <div className="frame-bg" aria-hidden>
            <span className="shard shard-a" />
            <span className="shard shard-b" />
            <span className="disc" />
            <span className="tick tick-tl" />
            <span className="tick tick-tr" />
            <span className="tick tick-bl" />
            <span className="tick tick-br" />
          </div>

          <div className="frame-grid">
            <div className="char-col">
              <CharSpot name="hero" present="start" hint={s.charHint} say={say} />
              {/* the flat skull, when the 3D character is switched off or cannot run */}
              <img src="/skull-logo.png" alt="" width={573} height={479} className="char-off absolute inset-x-[-10%] bottom-[8%] w-[120%] max-w-none" />
            </div>

            <div className="frame-copy">
              <p className="cut-in font-medium text-flame" style={d(0.25)}>
                {s.who}
              </p>
              <h1 className="display mt-3 text-[clamp(1.9rem,2.55vw,2.8rem)]">
                {s.headline.map((line, i) => (
                  <span key={line} className="cut-in block" style={d(0.32 + i * 0.08)}>
                    {line}
                  </span>
                ))}
              </h1>
              <div className="cut-in mt-6 flex flex-wrap justify-center gap-3 lg:justify-start" style={d(0.6)}>
                <a href="#contact" data-cheer className="btn btn-flame text-lg">
                  {s.book}
                </a>
                <a href="#work" className="btn btn-ghost text-lg">
                  {s.seeWork}
                </a>
              </div>
            </div>

            <div className="frame-side cut-in" style={d(0.7)}>
              <ul className="swatches" aria-hidden dir="ltr">
                {SWATCHES.map((c) => (
                  <li key={c.hex}>
                    <span style={{ background: c.hex }} />
                    {c.hex}
                  </li>
                ))}
              </ul>
              <div className="file-card">
                <p className="flex items-center gap-2.5 border-b-2 border-line pb-3" dir="ltr">
                  <img src="/skull-logo.png" alt="" className="h-8 w-auto" />
                  <span className="display text-xl text-flame">{PROFILE.handle}</span>
                </p>
                <ul className="mt-3 grid grid-cols-3 gap-3 lg:grid-cols-1 lg:gap-2.5">
                  {s.stats.map((st) => (
                    <li key={st.l} className="lg:flex lg:items-baseline lg:justify-between lg:gap-4">
                      <p className="display text-[clamp(1.7rem,2.4vw,2.4rem)] leading-none text-bone">
                        <bdi dir="ltr">{st.n}</bdi>
                      </p>
                      <p className="text-sm text-ash">{st.l}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <p className="frame-count" aria-hidden>
            <bdi dir="ltr">
              <span className="text-bone">01</span> / 06
            </bdi>
          </p>
          <a href="#work" className="frame-next" aria-label={s.seeWork}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M12 5v14M5 12l7 7 7-7" />
            </svg>
          </a>
        </div>
      </div>
    </section>
  );
}
