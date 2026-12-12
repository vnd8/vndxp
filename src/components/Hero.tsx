import type { CSSProperties } from 'react';
import { PROFILE, t } from '../content';
import { CharSpot, FitWord } from '../fx';
import type { Lang } from '../types';

const d = (s: number) => ({ ['--d' as string]: `${s}s` }) as CSSProperties;

// One stage: the name as wide as the page, the character standing in front of it,
// what he does on one side of him and the proof on the other.
export function Hero({ lang, onToggleLang, say }: { lang: Lang; onToggleLang: () => void; say: string | null }) {
  const s = t(lang);

  return (
    <section id="top" className="relative flex min-h-[calc(100svh-var(--dock))] flex-col overflow-x-clip border-b-2 border-line">
      {/* soft light behind him, in the hoodie's purple */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[85%] bg-[radial-gradient(60%_70%_at_50%_100%,rgba(91,75,138,0.6),transparent)]"
      />
      <div aria-hidden className="halftone pointer-events-none absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_50%_100%,#000_0%,transparent_65%)]" />

      {/* above the giant word, which can reach up over the bar on narrow screens */}
      <header className="wrap relative z-30 flex h-(--bar) shrink-0 items-center justify-between gap-4">
        <a href="#top" className="flex items-center gap-2.5" dir="ltr" aria-label="Anes">
          <img src="/skull-logo.png" alt="" className="h-9 w-auto" />
          <span className="text-sm font-medium text-ash">{PROFILE.handle}</span>
        </a>
        <div className="flex items-center gap-3">
          <button onClick={onToggleLang} className="btn btn-ghost px-4 py-1.5 text-sm" lang={lang === 'ar' ? 'en' : 'ar'}>
            {lang === 'ar' ? 'English' : 'عربي'}
          </button>
        </div>
      </header>

      <div className="wrap flex flex-1 flex-col justify-center pb-6 lg:pb-8">
        <FitWord text={s.word} lang={lang} />

        <div className="grid items-end gap-x-8 gap-y-7 lg:grid-cols-[1fr_auto_1fr]">
          <div className="char-col lg:order-2">
            <CharSpot name="hero" present="start" hint={s.charHint} say={say} />
            {/* the flat skull, when the 3D character is switched off or cannot run */}
            <img src="/skull-logo.png" alt="" width={573} height={479} className="char-off absolute inset-x-[-10%] bottom-[8%] w-[120%] max-w-none" />
          </div>

          <div className="relative z-10 text-center lg:order-1 lg:pb-3 lg:text-start">
            <p className="cut-in font-medium text-flame" style={d(0.25)}>
              {s.who}
            </p>
            <h1 className="display mt-3 text-[clamp(2.1rem,3.3vw,3.1rem)]">
              {s.headline.map((line, i) => (
                <span key={line} className="cut-in block" style={d(0.32 + i * 0.08)}>
                  {line}
                </span>
              ))}
            </h1>
            <div className="cut-in mt-7 flex flex-wrap justify-center gap-3 lg:justify-start" style={d(0.6)}>
              <a href="#contact" data-cheer className="btn btn-flame text-lg">
                {s.book}
              </a>
              <a href="#work" className="btn btn-ghost text-lg">
                {s.seeWork}
              </a>
            </div>
          </div>

          <ul className="cut-in relative z-10 grid grid-cols-3 gap-4 lg:order-3 lg:grid-cols-1 lg:gap-5 lg:justify-self-end lg:pb-3" style={d(0.7)}>
            {s.stats.map((st) => (
              <li key={st.l} className="text-center lg:text-end">
                <p className="display text-[clamp(2rem,3.4vw,3.4rem)] text-bone">
                  <bdi dir="ltr">{st.n}</bdi>
                </p>
                <p className="text-sm text-ash">{st.l}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
