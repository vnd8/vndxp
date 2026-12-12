import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { Work } from './types';
import { resolveVideo } from './video';

export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// A clip's cover. Asks for the sharp 16:9 poster when `sharp` is set and falls back to the
// standard thumbnail when the video has none. TikTok covers come through /api/thumb.
export function Cover({ work, sharp = false, className = '' }: { work: Work; sharp?: boolean; className?: string }) {
  const v = resolveVideo(work.url, work.thumbnailUrl);
  const [failed, setFailed] = useState(false);
  const src =
    (sharp && !failed && v.posterUrl) ||
    v.thumbnailUrl ||
    (v.platform === 'tiktok' ? `/api/thumb?url=${encodeURIComponent(work.url)}` : undefined);

  if (src) {
    return (
      <img
        src={src}
        alt=""
        loading={sharp ? undefined : 'lazy'}
        // YouTube answers a missing poster with a 120px placeholder rather than an error.
        onLoad={(e) => sharp && e.currentTarget.naturalWidth <= 120 && setFailed(true)}
        onError={() => setFailed(true)}
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }
  // Instagram gives no public cover image, so the reel's own embed is the preview.
  if (v.platform === 'instagram') {
    return (
      <iframe
        src={v.embedUrl}
        title=""
        tabIndex={-1}
        loading="lazy"
        scrolling="no"
        className="pointer-events-none absolute top-[-56px] left-0 h-[calc(100%+260px)] w-full border-0"
      />
    );
  }
  return <div className="h-full w-full bg-gradient-to-br from-hood to-blood" />;
}

export const PlayIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 14 14" aria-hidden>
    <path d="M3 1.2l9.5 5.8L3 12.8z" fill="currentColor" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
  </svg>
);

// The gold star from the character art.
export function Star({ size = 32, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className={className}>
      <path
        d="M12 2.2l2.8 6.1 6.7.8-5 4.6 1.4 6.6L12 17l-5.9 3.3 1.4-6.6-5-4.6 6.7-.8z"
        fill="var(--color-flame)"
        stroke="var(--color-blood)"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// Every section opens the same way: title and one line of text, with the section's own controls opposite.
export function SectionHead({ title, lede, children }: { title: ReactNode; lede?: string; children?: ReactNode }) {
  return (
    <div className="sec-head">
      <div className="min-w-0">
        <h2 className="display h2">{title}</h2>
        {lede && <p className="lede">{lede}</p>}
      </div>
      {children}
    </div>
  );
}

// A word set as large as its box allows: as wide as the box, unless that would make it taller than the box may be.
export function FitWord({ text, lang, className = '' }: { text: string; lang: string; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const b = box.current;
    const w = word.current;
    if (!b || !w) return;
    const fit = () => {
      w.style.fontSize = '100px';
      const r = w.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const maxH = parseFloat(getComputedStyle(b).maxHeight) || Infinity;
      w.style.fontSize = `${Math.floor(Math.min(b.clientWidth / r.width, maxH / r.height) * 100)}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(b);
    // The display face arrives after the first paint and is a different width from the fallback.
    document.fonts?.ready.then(fit).catch(() => {});
    document.fonts?.addEventListener?.('loadingdone', fit);
    return () => {
      ro.disconnect();
      document.fonts?.removeEventListener?.('loadingdone', fit);
    };
  }, [text, lang]);

  // The word sits a little behind the character: it drifts against the pointer, so the two read as two depths.
  useEffect(() => {
    const b = box.current;
    if (!b || reduced() || !matchMedia('(pointer: fine)').matches) return;
    const move = (e: PointerEvent) => {
      b.style.setProperty('--px', ((e.clientX / innerWidth - 0.5) * -22).toFixed(1) + 'px');
      b.style.setProperty('--py', ((e.clientY / innerHeight - 0.5) * -12).toFixed(1) + 'px');
    };
    addEventListener('pointermove', move, { passive: true });
    return () => removeEventListener('pointermove', move);
  }, []);

  return (
    <div ref={box} className={`word-box ${className}`} aria-hidden>
      <span ref={word} className="word word-in" lang={/[؀-ۿ]/.test(text) ? 'ar' : 'en'} dir="auto">
        {text}
      </span>
    </div>
  );
}

// What the character says. It hangs beside his head, on the side away from the flame.
export function Bubble({ say }: { say: string | null }) {
  if (!say) return null;
  return (
    <p key={say} dir="auto" className="bubble char-on bottom-[76%] left-[74%]">
      {say}
    </p>
  );
}

// Where the 3D character stands: feet at the bottom edge, flame tip at the top. Empty until he loads.
export function CharSpot({ name, present, hint, say }: { name: string; present: 'start' | 'end'; hint: string; say: string | null }) {
  return (
    <div data-char-anchor={name} data-char-present={present} className="pointer-events-none absolute inset-0 z-20">
      <div data-char-host className="char-on absolute -inset-x-[110%] -top-[42%] -bottom-[12%]" />
      <button
        type="button"
        data-char-hit
        aria-label={hint}
        title={hint}
        className="char-on pointer-events-auto absolute inset-x-[6%] top-[8%] bottom-0 cursor-grab touch-pan-y rounded-full active:cursor-grabbing"
      />
      <Bubble say={say} />
    </div>
  );
}
