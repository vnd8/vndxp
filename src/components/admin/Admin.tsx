import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { api, ApiError, getToken, setToken } from '../../api';
import { DEFAULT_SETTINGS, mergeSettings, type LangSettings, type SiteSettings } from '../../content';
import type { Credit, Drawing, Inquiry, Work } from '../../types';
import { platformName, resolveVideo } from '../../video';

type Tab = 'works' | 'credits' | 'inquiries' | 'drawings' | 'site';

export default function Admin() {
  const [signedIn, setSignedIn] = useState(!!getToken());
  const [tab, setTab] = useState<Tab>('works');

  useEffect(() => {
    document.documentElement.lang = 'ar';
    document.documentElement.dir = 'rtl';
  }, []);

  const signOut = useCallback(() => {
    setToken(null);
    setSignedIn(false);
  }, []);

  // How many requests are still unanswered, shown on the tab so they are not missed.
  const [fresh, setFresh] = useState(0);
  useEffect(() => {
    if (!signedIn) return;
    api<Inquiry[]>('inquiries')
      .then((list) => setFresh(list.filter((q) => q.status === 'new').length))
      .catch(() => {
        /* the tab itself reports errors */
      });
  }, [signedIn]);

  if (!signedIn) return <Login onDone={() => setSignedIn(true)} />;

  const tabs: [Tab, string][] = [
    ['works', 'المقاطع'],
    ['credits', 'الكريدت'],
    ['inquiries', 'الطلبات'],
    ['drawings', 'الرسمات'],
    ['site', 'نصوص الموقع والشخصية'],
  ];

  return (
    <div className="mx-auto min-h-screen max-w-5xl px-4 py-8 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
        <nav className="flex flex-wrap gap-1">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              aria-pressed={tab === id}
              className={`cursor-pointer px-4 py-2 ${tab === id ? 'bg-bone text-ink' : 'text-ash hover:text-bone'}`}
            >
              {label}
              {id === 'inquiries' && fresh > 0 && (
                <span className="ms-2 inline-block min-w-5 rounded-full bg-flame px-1.5 text-center text-xs font-semibold text-wine">{fresh}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="flex gap-5 text-sm text-ash">
          <a href="/" className="hover:text-bone">
            الموقع
          </a>
          <button onClick={signOut} className="cursor-pointer hover:text-bone">
            تسجيل خروج
          </button>
        </div>
      </header>
      <div className="mt-8">
        {tab === 'works' && <WorksAdmin onAuthError={signOut} />}
        {tab === 'credits' && <CreditsAdmin onAuthError={signOut} />}
        {tab === 'inquiries' && <InquiriesAdmin onAuthError={signOut} onFresh={setFresh} />}
        {tab === 'drawings' && <DrawingsAdmin onAuthError={signOut} />}
        {tab === 'site' && <SettingsAdmin onAuthError={signOut} />}
      </div>
    </div>
  );
}

function Login({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { token } = await api<{ token: string }>('login', 'POST', { password });
      setToken(token);
      onDone();
    } catch (err) {
      setError(err instanceof ApiError && err.status === 401 ? 'كلمة السر غلط.' : 'تعذر الاتصال بالسيرفر.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <form onSubmit={submit} className="w-full max-w-xs">
        <h1 className="text-2xl font-semibold">لوحة التحكم</h1>
        <label className="mt-6 block">
          <span className="text-sm text-ash">كلمة السر</span>
          <input type="password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
        </label>
        {error && <p className="mt-3 text-sm text-[#e0786f]">{error}</p>}
        <button disabled={busy || !password} className="mt-6 w-full cursor-pointer bg-bone py-3 font-semibold text-ink disabled:opacity-50">
          {busy ? '…' : 'دخول'}
        </button>
      </form>
    </div>
  );
}

// Loads a list and exposes a guarded mutate() that signs out on 401.
function useAdminList<T>(path: string, onAuthError: () => void) {
  const [items, setItems] = useState<T[]>([]);
  const [msg, setMsg] = useState('');
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(() => {
    api<T[]>(path)
      .then((list) => {
        setItems(list);
        setLoaded(true);
      })
      .catch((err) => (err instanceof ApiError && err.status === 401 ? onAuthError() : setMsg(err.message)));
  }, [path, onAuthError]);

  useEffect(load, [load]);

  const mutate = async (sub: string, method: string, body?: unknown, done?: string) => {
    try {
      await api(sub, method, body);
      setMsg(done || '');
      load();
      return true;
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onAuthError();
      else setMsg((err as Error).message);
      return false;
    }
  };

  return { items, msg, mutate, loaded };
}

const Field = ({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) => (
  <label className={`block ${wide ? 'sm:col-span-2' : ''}`}>
    <span className="text-sm text-ash">{label}</span>
    {children}
  </label>
);

const SubmitRow = ({ editing, onCancel, msg }: { editing: boolean; onCancel: () => void; msg: string }) => (
  <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
    <button className="cursor-pointer bg-bone px-5 py-2.5 font-semibold text-ink hover:bg-flame">{editing ? 'حفظ التعديل' : 'إضافة'}</button>
    {editing && (
      <button type="button" onClick={onCancel} className="cursor-pointer text-ash hover:text-bone">
        إلغاء
      </button>
    )}
    {msg && <span className="text-sm text-ash">{msg}</span>}
  </div>
);

const rowBtn = 'cursor-pointer text-sm text-ash hover:text-bone';

// Up and down arrows that move a row one place. The whole list is renumbered, so the order
// on the site is exactly the order shown here.
function MoveButtons({ index, count, onMove }: { index: number; count: number; onMove: (to: number) => void }) {
  const cls = 'flex h-7 w-7 cursor-pointer items-center justify-center border border-line text-ash hover:border-bone hover:text-bone disabled:cursor-default disabled:opacity-25 disabled:hover:border-line disabled:hover:text-ash';
  return (
    <div className="flex shrink-0 flex-col gap-1">
      <button type="button" className={cls} disabled={index === 0} onClick={() => onMove(index - 1)} aria-label="ارفعه فوق" title="ارفعه فوق">
        ▲
      </button>
      <button type="button" className={cls} disabled={index === count - 1} onClick={() => onMove(index + 1)} aria-label="نزّله تحت" title="نزّله تحت">
        ▼
      </button>
    </div>
  );
}
const moved = <T extends { id: string }>(items: T[], from: number, to: number) => {
  const ids = items.map((x) => x.id);
  ids.splice(to, 0, ids.splice(from, 1)[0]);
  return ids;
};

function WorksAdmin({ onAuthError }: { onAuthError: () => void }) {
  const { items, msg, mutate } = useAdminList<Work>('works', onAuthError);
  const blank = { url: '', titleEn: '', titleAr: '', category: '', thumbnailUrl: '', position: '0' };
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | null>(null);
  const set = (k: keyof typeof blank) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
  const categories = Array.from(new Set(items.map((w) => w.category)));
  const detected = form.url ? platformName[resolveVideo(form.url).platform] : '';

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await mutate(editing ? `works/${editing}` : 'works', editing ? 'PUT' : 'POST', form, editing ? 'تم الحفظ.' : 'تمت الإضافة.');
    if (ok) {
      setForm(blank);
      setEditing(null);
    }
  };

  return (
    <>
      <form onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
        <Field label={`رابط المقطع (يوتيوب، شورتس، انستقرام، تيك توك)${detected ? ` · ${detected}` : ''}`} wide>
          <input className="field" dir="ltr" value={form.url} onChange={set('url')} placeholder="https://" />
        </Field>
        <Field label="العنوان بالإنجليزي">
          <input className="field" value={form.titleEn} onChange={set('titleEn')} />
        </Field>
        <Field label="العنوان بالعربي (اختياري)">
          <input className="field" value={form.titleAr} onChange={set('titleAr')} />
        </Field>
        <Field label="التصنيف">
          <input className="field" list="cats" value={form.category} onChange={set('category')} placeholder="Gaming, Vlogs, Shorts…" />
          <datalist id="cats">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Field>
        <Field label="رابط صورة مصغرة (اختياري، يوتيوب يجيبها تلقائي)">
          <input className="field" dir="ltr" value={form.thumbnailUrl} onChange={set('thumbnailUrl')} />
        </Field>
        <Field label="الترتيب (الأصغر يطلع أول، وأول فيديو عريض يطلع كبير). أو استخدم الأسهم بالقائمة تحت">
          <input className="field" dir="ltr" inputMode="numeric" value={form.position} onChange={set('position')} />
        </Field>
        <SubmitRow editing={!!editing} onCancel={() => (setEditing(null), setForm(blank))} msg={msg} />
      </form>

      <ul className="mt-10 divide-y divide-line/60 border-t border-line">
        {items.map((w, i) => {
          const v = resolveVideo(w.url, w.thumbnailUrl);
          return (
            <li key={w.id} className="flex items-center gap-4 py-3">
              <MoveButtons index={i} count={items.length} onMove={(to) => mutate('works/order', 'PUT', { ids: moved(items, i, to) }, 'تم تغيير الترتيب.')} />
              <span className="w-6 text-ash" dir="ltr">
                {i + 1}
              </span>
              <div className="h-12 w-20 shrink-0 bg-coal">
                {v.thumbnailUrl && <img src={v.thumbnailUrl} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate">{w.titleAr || w.titleEn}</p>
                <p className="text-sm text-ash">
                  {w.category} / {platformName[v.platform]}
                </p>
              </div>
              <button
                className={rowBtn}
                onClick={() => {
                  setEditing(w.id);
                  setForm({ url: w.url, titleEn: w.titleEn, titleAr: w.titleAr || '', category: w.category, thumbnailUrl: w.thumbnailUrl || '', position: String(w.position ?? 0) });
                  scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                تعديل
              </button>
              <button className={rowBtn} onClick={() => confirm('حذف المقطع؟') && mutate(`works/${w.id}`, 'DELETE', undefined, 'تم الحذف.')}>
                حذف
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

// Shrinks a picked image to fit 400x400 and returns it as a data URL (WebP, or PNG where WebP can't be encoded).
async function resizeLogo(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => bad(new Error('Not an image'));
      i.src = url;
    });
    const scale = Math.min(1, 400 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * scale);
    c.height = Math.round(img.naturalHeight * scale);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    const webp = c.toDataURL('image/webp', 0.9);
    return webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/png');
  } finally {
    URL.revokeObjectURL(url);
  }
}

function CreditsAdmin({ onAuthError }: { onAuthError: () => void }) {
  const { items, msg, mutate } = useAdminList<Credit>('credits', onAuthError);
  const blank = { name: '', roleEn: '', roleAr: '', url: '', position: '0' };
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | null>(null);
  // undefined = keep the current logo, null = remove it, string = new logo (data URL)
  const [logo, setLogo] = useState<string | null | undefined>(undefined);
  const [currentLogo, setCurrentLogo] = useState<string | undefined>(undefined);
  const [logoError, setLogoError] = useState('');
  const set = (k: keyof typeof blank) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });
  const preview = logo === null ? undefined : logo ?? currentLogo;

  const reset = () => {
    setForm(blank);
    setEditing(null);
    setLogo(undefined);
    setCurrentLogo(undefined);
    setLogoError('');
  };

  const pickLogo = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setLogo(await resizeLogo(file));
      setLogoError('');
    } catch {
      setLogoError('هذا الملف مو صورة. جرب PNG أو JPG أو WebP.');
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const body = logo === undefined ? form : { ...form, logo };
    const ok = await mutate(editing ? `credits/${editing}` : 'credits', editing ? 'PUT' : 'POST', body, editing ? 'تم الحفظ.' : 'تمت الإضافة.');
    if (ok) reset();
  };

  return (
    <>
      <form onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
        <Field label="الاسم">
          <input className="field" value={form.name} onChange={set('name')} />
        </Field>
        <Field label="رابط القناة (اختياري)">
          <input className="field" dir="ltr" value={form.url} onChange={set('url')} placeholder="https://youtube.com/@…" />
        </Field>
        <Field label="الوصف بالإنجليزي (مثلاً: YouTube · 2M subscribers)">
          <input className="field" value={form.roleEn} onChange={set('roleEn')} />
        </Field>
        <Field label="الوصف بالعربي">
          <input className="field" value={form.roleAr} onChange={set('roleAr')} />
        </Field>
        <Field label="الترتيب (الأصغر يطلع أول). أو استخدم الأسهم بالقائمة تحت">
          <input className="field" dir="ltr" inputMode="numeric" value={form.position} onChange={set('position')} />
        </Field>
        <div className="block">
          <span className="text-sm text-ash">الشعار (اختياري)</span>
          <div className="mt-2 flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-coal ring-1 ring-line">
              {preview ? <img src={preview} alt="" className="h-full w-full object-contain" /> : <span className="text-xs text-ash">بدون</span>}
            </div>
            <label className="cursor-pointer border border-line px-4 py-2 text-sm hover:border-bone">
              {preview ? 'غيّر الصورة' : 'اختر صورة'}
              <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={pickLogo} />
            </label>
            {preview && (
              <button type="button" onClick={() => setLogo(null)} className={rowBtn}>
                شيل الشعار
              </button>
            )}
          </div>
          {logoError && <p className="mt-2 text-sm text-[#ff8a7a]">{logoError}</p>}
        </div>
        <SubmitRow editing={!!editing} onCancel={reset} msg={msg} />
      </form>

      <ul className="mt-10 divide-y divide-line/60 border-t border-line">
        {items.map((c, i) => (
          <li key={c.id} className="flex items-center gap-4 py-3">
            <MoveButtons index={i} count={items.length} onMove={(to) => mutate('credits/order', 'PUT', { ids: moved(items, i, to) }, 'تم تغيير الترتيب.')} />
            <span className="w-6 text-ash" dir="ltr">
              {i + 1}
            </span>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-coal">
              {c.logoUrl && <img src={c.logoUrl} alt="" className="h-full w-full object-contain" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{c.name}</p>
              <p className="text-sm text-ash">{c.roleAr || c.roleEn}</p>
            </div>
            <button
              className={rowBtn}
              onClick={() => {
                setEditing(c.id);
                setForm({ name: c.name, roleEn: c.roleEn || '', roleAr: c.roleAr || '', url: c.url || '', position: String(c.position) });
                setLogo(undefined);
                setCurrentLogo(c.logoUrl);
                setLogoError('');
                scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              تعديل
            </button>
            <button className={rowBtn} onClick={() => confirm('حذف؟') && mutate(`credits/${c.id}`, 'DELETE', undefined, 'تم الحذف.')}>
              حذف
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

const STATUS: Record<Inquiry['status'], string> = { new: 'جديد', replied: 'تم الرد', archived: 'مؤرشف' };

function InquiriesAdmin({ onAuthError, onFresh }: { onAuthError: () => void; onFresh: (n: number) => void }) {
  const { items, msg, mutate, loaded } = useAdminList<Inquiry>('inquiries', onAuthError);
  const [notes, setNotes] = useState<Record<string, string>>({});
  useEffect(() => {
    if (loaded) onFresh(items.filter((q) => q.status === 'new').length);
  }, [items, loaded, onFresh]);

  if (items.length === 0) return <p className="text-ash">ما فيه طلبات للحين.</p>;

  return (
    <>
      {msg && <p className="mb-4 text-sm text-ash">{msg}</p>}
      <ul className="divide-y divide-line/60 border-t border-line">
        {items.map((q) => (
          <li key={q.id} className="py-6">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <p className="text-lg font-medium">{q.name}</p>
              <span className="text-sm text-ash">{new Date(q.createdAt).toLocaleDateString('ar')}</span>
            </div>
            <p className="mt-1 text-ash" dir="ltr">
              {q.contact}
            </p>
            <p className="mt-3 text-sm">
              {q.projectType}
              {q.budget && <span className="text-ash"> / {q.budget}</span>}
            </p>
            {q.details && <p className="mt-2 max-w-[70ch] whitespace-pre-wrap text-sm text-ash">{q.details}</p>}
            <textarea
              className="field mt-4 min-h-16 text-sm"
              placeholder="ملاحظاتك"
              value={notes[q.id] ?? q.notes}
              onChange={(e) => setNotes({ ...notes, [q.id]: e.target.value })}
            />
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              {(Object.keys(STATUS) as Inquiry['status'][]).map((st) => (
                <button
                  key={st}
                  onClick={() => mutate(`inquiries/${q.id}`, 'PATCH', { status: st, notes: notes[q.id] ?? q.notes }, 'تم الحفظ.')}
                  aria-pressed={q.status === st}
                  className={`cursor-pointer px-3 py-1.5 ${q.status === st ? 'bg-bone text-ink' : 'border border-line text-ash hover:text-bone'}`}
                >
                  {STATUS[st]}
                </button>
              ))}
              <button
                className={`${rowBtn} ms-auto`}
                onClick={() => confirm('حذف الطلب؟') && mutate(`inquiries/${q.id}`, 'DELETE', undefined, 'تم الحذف.')}
              >
                حذف
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

function DrawingsAdmin({ onAuthError }: { onAuthError: () => void }) {
  const { items, msg, mutate } = useAdminList<Drawing>('drawings', onAuthError);

  if (items.length === 0) return <p className="text-ash">ما فيه رسمات للحين.</p>;

  return (
    <>
      {msg && <p className="mb-4 text-sm text-ash">{msg}</p>}
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((d) => (
          <li key={d.id}>
            <a href={d.imageUrl} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-xl border-2 border-line bg-white hover:border-flame">
              <img src={d.imageUrl} alt="" loading="lazy" className="block aspect-[8/5] w-full object-contain" />
            </a>
            <div className="mt-2 flex items-baseline gap-3">
              <p className="min-w-0 flex-1 truncate font-medium" dir="auto">
                {d.name || 'بدون اسم'}
              </p>
              <span className="text-sm text-ash">{new Date(d.createdAt).toLocaleDateString('ar')}</span>
              <button className={rowBtn} onClick={() => confirm('حذف الرسمة؟') && mutate(`drawings/${d.id}`, 'DELETE', undefined, 'تم الحذف.')}>
                حذف
              </button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

// ---------- the site's own text, numbers, links and the 3D character ----------

const LANGS: ['ar' | 'en', string][] = [
  ['ar', 'العربي'],
  ['en', 'الإنجليزي'],
];

function SettingsAdmin({ onAuthError }: { onAuthError: () => void }) {
  const [form, setForm] = useState<SiteSettings | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('settings')
      .then((raw) => setForm(mergeSettings(raw)))
      .catch((err) => (err instanceof ApiError && err.status === 401 ? onAuthError() : setMsg(err.message)));
  }, [onAuthError]);

  if (!form) return <p className="text-ash">{msg || '…'}</p>;

  const setLang = (l: 'ar' | 'en', patch: Partial<LangSettings>) => setForm({ ...form, [l]: { ...form[l], ...patch } });
  const setProfile = (k: keyof SiteSettings['profile']) => (e: ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, profile: { ...form.profile, [k]: e.target.value } });
  // Always three boxes for the headline and the numbers, even when fewer are saved.
  const three = <T,>(list: T[], blank: T) => [0, 1, 2].map((i) => list[i] ?? blank);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    try {
      await api('settings', 'PUT', form);
      setForm(mergeSettings(await api('settings')));
      setMsg('تم الحفظ. افتح الموقع وحدّث الصفحة وتشوف التغيير.');
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) onAuthError();
      else setMsg((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const box = 'border border-line p-5';
  const h = 'mb-4 text-lg font-semibold';

  return (
    <form onSubmit={save} className="grid gap-6">
      <section className={box}>
        <h2 className={h}>الشخصية الثلاثية الأبعاد</h2>
        <label className="flex cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            className="h-5 w-5 accent-[#fbc344]"
            checked={form.character3d}
            onChange={(e) => setForm({ ...form, character3d: e.target.checked })}
          />
          <span>شغّل الشخصية بالموقع (توقف قدام الكلمة الضخمة، تمشي على شريط التايم لاين، وتطلع فوق نموذج الطلب)</span>
        </label>
        <p className="mt-2 text-sm text-ash">لو طفيتها يرجع الموقع لشعار الجمجمة العادي.</p>
      </section>

      {LANGS.map(([l, name]) => (
        <section key={l} className={box} dir={l === 'ar' ? 'rtl' : 'ltr'}>
          <h2 className={h} dir="rtl">
            نصوص الواجهة: {name}
          </h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="الكلمة الضخمة ورا الشخصية (اسمك مثلاً)" wide>
              <input className="field" value={form[l].word} onChange={(e) => setLang(l, { word: e.target.value })} maxLength={16} dir="auto" />
            </Field>
            <Field label="السطر الصغير فوق العنوان" wide>
              <input className="field" value={form[l].who} onChange={(e) => setLang(l, { who: e.target.value })} maxLength={120} />
            </Field>
            {three(form[l].headline, '').map((line, i) => (
              <Field key={i} label={`العنوان الكبير، سطر ${i + 1}`} wide={i === 2}>
                <input
                  className="field"
                  value={line}
                  maxLength={80}
                  onChange={(e) => {
                    const headline = three(form[l].headline, '');
                    headline[i] = e.target.value;
                    setLang(l, { headline });
                  }}
                />
              </Field>
            ))}
            {three(form[l].stats, { n: '', l: '' }).map((st, i) => (
              <div key={i} className="grid grid-cols-[6rem_1fr] gap-3 sm:col-span-2">
                <Field label={`رقم ${i + 1}`}>
                  <input
                    className="field"
                    dir="ltr"
                    value={st.n}
                    maxLength={12}
                    onChange={(e) => {
                      const stats = three(form[l].stats, { n: '', l: '' }).map((x) => ({ ...x }));
                      stats[i].n = e.target.value;
                      setLang(l, { stats });
                    }}
                  />
                </Field>
                <Field label="وصفه">
                  <input
                    className="field"
                    value={st.l}
                    maxLength={40}
                    onChange={(e) => {
                      const stats = three(form[l].stats, { n: '', l: '' }).map((x) => ({ ...x }));
                      stats[i].l = e.target.value;
                      setLang(l, { stats });
                    }}
                  />
                </Field>
              </div>
            ))}
            <Field label="كلام الشخصية (كل سطر جملة، تقولها لما الزائر يضغط عليها)" wide>
              <textarea
                className="field min-h-36"
                value={form[l].bubbles.join('\n')}
                onChange={(e) => setLang(l, { bubbles: e.target.value.split('\n').slice(0, 8) })}
              />
            </Field>
          </div>
        </section>
      ))}

      <section className={box}>
        <h2 className={h}>وسائل التواصل</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="رقم الواتساب (مع مفتاح الدولة)">
            <input className="field" dir="ltr" value={form.profile.whatsapp} onChange={setProfile('whatsapp')} />
          </Field>
          <Field label="الإيميل">
            <input className="field" dir="ltr" value={form.profile.email} onChange={setProfile('email')} />
          </Field>
          <Field label="رابط يوتيوب">
            <input className="field" dir="ltr" value={form.profile.youtubeUrl} onChange={setProfile('youtubeUrl')} />
          </Field>
          <Field label="رابط إكس (تويتر)">
            <input className="field" dir="ltr" value={form.profile.twitterUrl} onChange={setProfile('twitterUrl')} />
          </Field>
          <Field label="رابط انستقرام">
            <input className="field" dir="ltr" value={form.profile.instagramUrl} onChange={setProfile('instagramUrl')} />
          </Field>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-4">
        <button disabled={busy} className="cursor-pointer bg-bone px-5 py-2.5 font-semibold text-ink hover:bg-flame disabled:opacity-50">
          {busy ? '…' : 'حفظ'}
        </button>
        <button
          type="button"
          className={rowBtn}
          onClick={() => confirm('ترجع كل النصوص للأصلية؟ (ما تنحفظ إلا لما تضغط حفظ)') && setForm(structuredClone(DEFAULT_SETTINGS))}
        >
          رجّع النصوص الأصلية
        </button>
        {msg && <span className="text-sm text-ash">{msg}</span>}
      </div>
    </form>
  );
}
