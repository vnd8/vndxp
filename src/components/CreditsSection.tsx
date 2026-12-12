import { t } from '../content';
import { SectionHead } from '../fx';
import type { Credit, Lang } from '../types';
import { YouTubeIcon } from './BrandIcons';

// The creators he edits for: one even row of channel cards, each opening the channel.
export function CreditsSection({ lang, credits }: { lang: Lang; credits: Credit[] }) {
  const s = t(lang);
  return (
    <section id="credits" className="sec border-y-2 border-line bg-coal">
      <div className="wrap">
        <SectionHead title={s.creditsTitle} />

        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {credits.map((c) => {
            const role = (lang === 'ar' && c.roleAr) || c.roleEn;
            const cls = 'card lift flex h-full items-center gap-5 bg-ink p-4 sm:p-5';
            const inner = (
              <>
                <span className="flex h-[4.5rem] w-[4.5rem] shrink-0 items-center justify-center overflow-hidden rounded-full border-[3px] border-blood bg-bone sm:h-20 sm:w-20">
                  {c.logoUrl ? (
                    <img src={c.logoUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
                  ) : (
                    <span className="display pt-1 text-4xl text-blood">{c.name.slice(0, 1)}</span>
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="display block truncate text-[clamp(1.6rem,2.4vw,2.1rem)] text-bone" dir="auto">
                    {c.name}
                  </span>
                  {role && (
                    <span className="mt-1 flex items-center gap-2 text-sm text-ash">
                      <YouTubeIcon size={14} className="shrink-0" />
                      <span className="truncate">{role}</span>
                    </span>
                  )}
                </span>
                {c.url && (
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-line text-bone transition-colors group-hover:border-blood group-hover:bg-flame group-hover:text-wine">
                    <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden className="rtl:-scale-x-100">
                      <path d="M4 12L12 4M5.5 4H12v6.500" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span className="sr-only">{s.openChannel}</span>
                  </span>
                )}
              </>
            );
            return (
              <li key={c.id}>
                {c.url ? (
                  <a href={c.url} target="_blank" rel="noopener noreferrer" className={`group ${cls}`}>
                    {inner}
                  </a>
                ) : (
                  <div className={cls.replace('lift ', '')}>{inner}</div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
