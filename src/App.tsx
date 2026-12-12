import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';
import { applySettings, cachedSettings, cacheSettings, mergeSettings, t, type SiteSettings } from './content';
import { reduced } from './fx';
import type { Credit, Lang, Work } from './types';
import { Dock } from './components/Dock';
import { Hero } from './components/Hero';
import { Player, WorkSection } from './components/WorkSection';
import { CreditsSection } from './components/CreditsSection';
import { Process } from './components/Process';
import { BookSection } from './components/BookSection';
import { PaintSection } from './components/PaintSection';
import { Footer } from './components/Footer';
import type { CharMode } from './character/Stage';

const Admin = lazy(() => import('./components/admin/Admin'));
// three.js and the character load on their own, after the page is up.
const Stage = lazy(() => import('./character/Stage'));

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem('lang');
    if (saved === 'ar' || saved === 'en') return saved;
  } catch {
    /* storage unavailable */
  }
  // English unless the visitor has switched to Arabic before.
  return 'en';
}

const isAdmin = location.pathname.startsWith('/admin');

// Text saved from the admin on an earlier visit is applied before the first paint.
const cached = isAdmin ? null : cachedSettings();
if (cached) applySettings(cached);

export default function App() {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [works, setWorks] = useState<Work[] | null>(null);
  const [credits, setCredits] = useState<Credit[]>([]);
  const [playing, setPlaying] = useState<Work | null>(null);
  const [settings, setSettings] = useState<SiteSettings | null>(cached);
  // A first visit waits a moment for the saved text, so the default never flashes first.
  const [ready, setReady] = useState(!!cached);

  useEffect(() => {
    if (isAdmin) return;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      localStorage.setItem('lang', lang);
    } catch {
      /* storage unavailable */
    }
  }, [lang]);

  useEffect(() => {
    if (isAdmin) return;
    api<Work[]>('works').then(setWorks).catch(() => setWorks([]));
    api<Credit[]>('credits').then(setCredits).catch(() => setCredits([]));
    const giveUp = setTimeout(() => setReady(true), 900);
    api('settings')
      .then((raw) => {
        const s = mergeSettings(raw);
        applySettings(s);
        cacheSettings(s);
        setSettings(s);
      })
      .catch(() => {
        /* the defaults stay */
      })
      .finally(() => {
        clearTimeout(giveUp);
        setReady(true);
      });
    return () => clearTimeout(giveUp);
  }, []);

  // ---------- the 3D character ----------
  const [charFailed, setCharFailed] = useState(false);
  const [charStart, setCharStart] = useState(false);
  const [charReady, setCharReady] = useState(false);
  const [charMode, setCharMode] = useState<CharMode>('hero');
  // Which line he is saying: a number counts through his lines, 'book' is his line at the booking form,
  // and an object is a line one of his moves says itself (like "6 7").
  const [say, setSay] = useState<number | 'book' | { text: string } | null>(null);
  const sayNext = useRef(0);
  const sayTimer = useRef(0);
  const want3d = !isAdmin && ready && !charFailed && settings?.character3d !== false && !reduced();

  // The hero leaves room for him as soon as we know he is coming, so nothing jumps when he lands.
  useEffect(() => {
    if (want3d) document.documentElement.dataset.charRoom = '1';
    else delete document.documentElement.dataset.charRoom;
  }, [want3d]);
  useEffect(() => {
    if (!want3d) return;
    const id = setTimeout(() => setCharStart(true), 250);
    return () => clearTimeout(id);
  }, [want3d]);

  const speak = useCallback((hold: number, what?: 'book' | { text: string }) => {
    setSay(what ?? sayNext.current++);
    clearTimeout(sayTimer.current);
    sayTimer.current = window.setTimeout(() => setSay(null), hold);
  }, []);
  const onReady = useCallback(() => setCharReady(true), []);
  // He says hello the first time he stands in the hero, and asks for the brief the first time he reaches the form.
  const greeted = useRef({ hero: false, book: false });
  useEffect(() => {
    if (!charReady || (charMode !== 'hero' && charMode !== 'book') || greeted.current[charMode]) return;
    greeted.current[charMode] = true;
    const book = charMode === 'book';
    sayTimer.current = window.setTimeout(() => speak(4200, book ? 'book' : undefined), 800);
  }, [charReady, charMode, speak]);
  const onPoke = useCallback(() => speak(3600), [speak]);
  const onSay = useCallback((text: string, hold: number) => speak(hold, { text }), [speak]);
  const onFail = useCallback(() => setCharFailed(true), []);
  useEffect(() => () => clearTimeout(sayTimer.current), []);

  if (isAdmin) {
    return (
      <Suspense fallback={null}>
        <Admin />
      </Suspense>
    );
  }
  if (!ready) return null;

  const bubbles = t(lang).bubbles;
  const line =
    !charReady || say === null
      ? null
      : say === 'book'
        ? t(lang).bookBubble
        : typeof say === 'object'
          ? say.text
          : bubbles.length
            ? bubbles[say % bubbles.length]
            : null;

  return (
    <>
      <main className="overflow-x-clip">
        <Hero lang={lang} onToggleLang={() => setLang(lang === 'ar' ? 'en' : 'ar')} say={charMode === 'hero' ? line : null} />
        <WorkSection lang={lang} works={works} onPlay={setPlaying} />
        {credits.length > 0 && <CreditsSection lang={lang} credits={credits} />}
        <Process lang={lang} />
        <BookSection lang={lang} say={charMode === 'book' ? line : null} />
        <PaintSection lang={lang} />
      </main>
      <Footer lang={lang} />
      <Dock lang={lang} hasCredits={credits.length > 0} />
      {playing && <Player work={playing} lang={lang} onClose={() => setPlaying(null)} />}
      {want3d && charStart && (
        <Suspense fallback={null}>
          <Stage hidden={playing !== null} onReady={onReady} onMode={setCharMode} onPoke={onPoke} onFail={onFail} onSay={onSay} />
        </Suspense>
      )}
    </>
  );
}
