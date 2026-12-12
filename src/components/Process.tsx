import { t, TOOLS } from '../content';
import { SectionHead } from '../fx';
import type { Lang } from '../types';

// The four steps are a real sequence, so they sit on four tracks, each clip starting
// where the one above it hands over, the way a finished edit stacks up in a timeline.
const CLIP = ['bg-hood text-bone', 'bg-blood text-bone', 'bg-flame text-wine', 'bg-bone text-ink'];
const START = ['lg:ms-0', 'lg:ms-[20%]', 'lg:ms-[40%]', 'lg:ms-[60%]'];

export function Process({ lang }: { lang: Lang }) {
  const s = t(lang);
  return (
    <section id="process" className="sec">
      <div className="wrap">
        <SectionHead title={s.processTitle} lede={s.processLede} />

        <div className="overflow-hidden rounded-3xl border-2 border-line bg-coal">
          <div className="ruler h-4 border-b-2 border-line opacity-70" aria-hidden />
          <ol>
            {s.steps.map((st, i) => (
              <li key={st.t} className="flex items-stretch border-b-2 border-line last:border-b-0">
                <span className="display flex w-12 shrink-0 items-center justify-center border-e-2 border-line pt-1 text-3xl text-ash sm:w-16" dir="ltr">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1 p-2 sm:p-2.5">
                  <div className={`rounded-xl px-5 py-4 lg:w-[40%] ${CLIP[i]} ${START[i]}`}>
                    <h3 className="display text-2xl sm:text-[1.75rem]">{st.t}</h3>
                    <p className="mt-1 font-normal opacity-85">{st.d}</p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="mt-14">
          <h3 className="display text-[clamp(1.9rem,3.4vw,2.75rem)] text-bone">{s.toolsTitle}</h3>
          <ul className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {TOOLS.map((tool) => (
              <li key={tool.short} className="card flex items-center gap-3.5 p-3">
                <span
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 border-current text-xl font-bold sm:h-14 sm:w-14"
                  style={{ color: tool.color, background: tool.bg }}
                  dir="ltr"
                  aria-hidden
                >
                  {tool.short}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-medium" dir="ltr">
                    {tool.name}
                  </span>
                  <span className="text-sm text-ash">{tool.light ? s.tools.light : s.tools.main}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
