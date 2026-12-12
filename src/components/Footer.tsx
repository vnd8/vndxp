import { PROFILE, t } from '../content';
import type { Lang } from '../types';

// The end card. Bottom padding keeps the last line clear of the fixed timeline and of the character standing on it.
export function Footer({ lang }: { lang: Lang }) {
  const s = t(lang);
  return (
    <footer className="border-t-2 border-line pb-[calc(var(--dock)+4.5rem)]">
      <div className="wrap flex flex-wrap items-end justify-between gap-x-10 gap-y-8 pt-16 pb-12">
        <div>
          <p className="display h2">{s.endCard}</p>
          <p className="lede">{s.endLede}</p>
        </div>
        <a href="#contact" data-cheer className="btn btn-flame text-lg">
          {s.book}
        </a>
      </div>
      <div className="wrap flex flex-wrap items-center justify-between gap-4 border-t-2 border-line py-6 text-sm text-ash">
        <span dir="ltr">
          © {new Date().getFullYear()} Anes {PROFILE.handle}
        </span>
        <a href="#top" className="hover:text-bone">
          {s.top}
        </a>
      </div>
    </footer>
  );
}
