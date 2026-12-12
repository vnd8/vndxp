import { useEffect, useRef, useState } from 'react';
import { t } from '../content';
import { Cover, PlayIcon, SectionHead } from '../fx';
import type { Lang, Work } from '../types';
import { platformName, resolveVideo } from '../video';

const title = (w: Work, lang: Lang) => (lang === 'ar' && w.titleAr) || w.titleEn;

const frame = 'lift relative overflow-hidden border-2 border-line bg-coal';

export function WorkSection({ lang, works, onPlay }: { lang: Lang; works: Work[] | null; onPlay: (w: Work) => void }) {
  const s = t(lang);
  const [category, setCategory] = useState('all');

  const all = works || [];
  const categories = Array.from(new Set(all.map((w) => w.category)));
  // A category that has just lost its last clip must not leave the grid empty.
  const active = category === 'all' || categories.includes(category) ? category : 'all';
  const shown = all.filter((w) => active === 'all' || w.category === active);
  const wide = shown.filter((w) => !resolveVideo(w.url).vertical);
  const reels = shown.filter((w) => resolveVideo(w.url).vertical);
  // The first wide clip is the feature: the owner puts the best one first in the admin.
  const [lead, ...rest] = wide;

  return (
    <section id="work" className="sec">
      <div className="wrap">
        <SectionHead title={s.workTitle} lede={s.workLede}>
          {categories.length > 1 && (
            <div className="flex flex-wrap gap-2" role="group" aria-label={s.workTitle}>
              {['all', ...categories].map((c) => (
                <button key={c} onClick={() => setCategory(c)} aria-pressed={active === c} className="chip">
                  {c === 'all' ? s.all : c}
                  <i className="tc">{c === 'all' ? all.length : all.filter((w) => w.category === c).length}</i>
                </button>
              ))}
            </div>
          )}
        </SectionHead>

        {works && shown.length === 0 && <p className="text-ash">{s.noWork}</p>}

        {!works && (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <li key={i} className="aspect-video animate-pulse rounded-2xl bg-coal motion-reduce:animate-none" />
            ))}
          </ul>
        )}

        {lead && (
          <button
            onClick={() => onPlay(lead)}
            className="group grid w-full cursor-pointer items-center gap-x-10 gap-y-5 text-start lg:grid-cols-[1.7fr_1fr]"
            aria-label={`${s.play}: ${title(lead, lang)}`}
          >
            <div className={`${frame} aspect-video rounded-3xl`}>
              <Cover work={lead} sharp className="transition-transform duration-500 group-hover:scale-[1.03]" />
            </div>
            <div className="min-w-0">
              <span className="tag">{lead.category}</span>
              <h3 className="display mt-4 line-clamp-4 text-[clamp(1.8rem,3vw,2.6rem)] text-bone" dir="auto">
                {title(lead, lang)}
              </h3>
              <p className="mt-2 text-ash">{platformName[resolveVideo(lead.url).platform]}</p>
              <span className="btn btn-flame mt-6 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 group-hover:shadow-[6px_6px_0_var(--color-blood)]">
                <PlayIcon size={15} />
                {s.watch}
              </span>
            </div>
          </button>
        )}

        {rest.length > 0 && (
          <ul className="mt-12 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((w) => (
              <li key={w.id}>
                <button onClick={() => onPlay(w)} className="group block w-full cursor-pointer text-start" aria-label={`${s.play}: ${title(w, lang)}`}>
                  <div className={`${frame} aspect-video rounded-2xl`}>
                    <Cover work={w} className="transition-transform duration-500 group-hover:scale-105" />
                    <span className="play absolute end-3 bottom-3 h-11 w-11">
                      <PlayIcon size={14} />
                    </span>
                  </div>
                  <div className="mt-3.5 flex items-start justify-between gap-3">
                    <h3 className="line-clamp-2 min-w-0 text-[1.0625rem] leading-snug font-medium" dir="auto">
                      {title(w, lang)}
                    </h3>
                    <span className="tag mt-0.5 shrink-0">{w.category}</span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}

        {reels.length > 0 && (
          <div className={wide.length > 0 ? 'mt-20' : ''}>
            <h3 className="display text-[clamp(1.9rem,3.4vw,2.75rem)] text-bone">{s.reelsTitle}</h3>
            <ul className="-mx-5 mt-6 flex snap-x gap-4 overflow-x-auto px-5 pt-1 pb-4 sm:mx-0 sm:grid sm:grid-cols-[repeat(auto-fill,minmax(190px,1fr))] sm:gap-x-6 sm:gap-y-8 sm:overflow-visible sm:px-0 sm:pb-0">
              {reels.map((w) => {
                const v = resolveVideo(w.url, w.thumbnailUrl);
                return (
                  <li key={w.id} className="w-[200px] shrink-0 snap-start sm:w-auto">
                    <button onClick={() => onPlay(w)} className="group block w-full cursor-pointer text-start" aria-label={`${s.play}: ${title(w, lang)}`}>
                      <div className={`${frame} aspect-[9/16] rounded-2xl`}>
                        <Cover work={w} className="transition-transform duration-500 group-hover:scale-105" />
                        <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-transparent to-transparent" />
                        <span className="tag absolute start-3 top-3 border-transparent bg-ink/85 text-bone">{platformName[v.platform]}</span>
                        <p className="absolute inset-x-3 bottom-3.5 line-clamp-2 pe-12 text-sm font-medium" dir="auto">
                          {title(w, lang)}
                        </p>
                        <span className="play absolute end-3 bottom-3 h-10 w-10">
                          <PlayIcon size={13} />
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

export function Player({ work, lang, onClose }: { work: Work; lang: Lang; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const s = t(lang);
  const v = resolveVideo(work.url, work.thumbnailUrl);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      className="m-auto w-full max-w-5xl bg-transparent p-4 text-bone backdrop:bg-ink/90 backdrop:backdrop-blur-sm"
    >
      <div className="mb-4 flex items-center justify-between gap-4">
        <p className="truncate font-medium" dir="auto">
          {title(work, lang)}
        </p>
        <div className="flex shrink-0 items-center gap-4 text-sm">
          <a href={work.url} target="_blank" rel="noopener noreferrer" className="text-ash hover:text-bone">
            {s.open} {platformName[v.platform]}
          </a>
          <button onClick={() => ref.current?.close()} className="btn btn-flame px-4 py-1.5 shadow-[3px_3px_0_var(--color-blood)]">
            {s.close}
          </button>
        </div>
      </div>
      <div className={`mx-auto overflow-hidden rounded-2xl border-[3px] border-blood bg-black ${v.vertical ? 'aspect-[9/16] max-h-[78vh] max-w-[400px]' : 'aspect-video'}`}>
        <iframe
          src={v.embedUrl}
          title={title(work, lang)}
          className="h-full w-full border-0"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      </div>
    </dialog>
  );
}
