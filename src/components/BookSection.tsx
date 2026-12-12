import { useState, type FormEvent } from 'react';
import { api } from '../api';
import { PROFILE, PROJECT_TYPES, t } from '../content';
import { CharSpot, SectionHead } from '../fx';
import type { Lang } from '../types';
import { InstagramIcon, WhatsAppIcon, XIcon, YouTubeIcon } from './BrandIcons';

const empty = { name: '', contact: '', projectType: PROJECT_TYPES[0].en, budget: '', details: '' };

export function BookSection({ lang, say }: { lang: Lang; say: string | null }) {
  const s = t(lang);
  const [form, setForm] = useState(empty);
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');

  const set = (k: keyof typeof empty) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.contact.trim()) return setError(s.required);
    setError('');
    setState('sending');
    try {
      await api('inquiries', 'POST', { ...form, budget: form.budget ? `USD ${form.budget}` : '' });
      setState('sent');
      // the character jumps for it
      dispatchEvent(new Event('char:jump'));
      setForm(empty);
    } catch {
      setState('idle');
      setError(s.failed);
    }
  };

  const channels = [
    { href: `mailto:${PROFILE.email}`, label: 'Email', value: PROFILE.email, Icon: null },
    { href: PROFILE.instagramUrl, label: 'Instagram', value: PROFILE.handle, Icon: InstagramIcon },
    { href: PROFILE.youtubeUrl, label: 'YouTube', value: PROFILE.handle, Icon: YouTubeIcon },
    { href: PROFILE.twitterUrl, label: 'X', value: PROFILE.handle, Icon: XIcon },
  ];

  return (
    <section id="contact" className="sec border-t-2 border-line bg-coal">
      <div className="wrap">
        <SectionHead
          title={s.contactTitle.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
          lede={s.contactLede}
        >
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <a href={PROFILE.whatsappUrl} target="_blank" rel="noopener noreferrer" data-cheer className="btn btn-flame text-lg">
              <WhatsAppIcon size={20} />
              {s.whatsappCta}
            </a>
            <p className="tc text-sm text-ash">
              <bdi dir="ltr">{PROFILE.whatsapp}</bdi>
            </p>
          </div>
        </SectionHead>

        <div className="grid gap-x-14 gap-y-12 lg:grid-cols-[1.35fr_1fr]" style={{ ['--book-char' as string]: 'clamp(120px, 14vw, 170px)' }}>
          {/* The form. The character stands on its top edge once the visitor gets here. */}
          <div className="relative mt-[calc(var(--book-char)-1rem)] lg:mt-[calc(var(--book-char)-3rem)]">
            <div className="absolute end-[9%] bottom-full h-(--book-char) w-[calc(var(--book-char)*0.62)] translate-y-[5px]">
              <CharSpot name="book" present="start" hint={s.charHint} say={say} />
            </div>
            <img src="/skull-logo.png" alt="" className="char-off absolute end-8 bottom-full w-28 translate-y-[22%] sm:w-32" />
            {/* The answer takes the form's place without changing the panel's size, so the page does not jump. */}
            <div className="sticker relative grid rounded-3xl bg-ink p-6 sm:p-10">
              {state === 'sent' && (
                <div role="status" className="col-start-1 row-start-1 self-center">
                  <p className="display text-4xl text-flame">{s.sent}</p>
                  <button onClick={() => setState('idle')} className="btn btn-ghost mt-8">
                    {s.sendAnother}
                  </button>
                </div>
              )}
              <form
                onSubmit={submit}
                inert={state === 'sent'}
                className={`col-start-1 row-start-1 grid gap-6 sm:grid-cols-2 ${state === 'sent' ? 'invisible' : ''}`}
                noValidate
              >
                <h3 className="display text-3xl sm:col-span-2">{s.formTitle}</h3>
                <label className="block">
                  <span className="text-sm text-ash">{s.name}</span>
                  <input className="field" value={form.name} onChange={set('name')} autoComplete="name" required />
                </label>
                <label className="block">
                  <span className="text-sm text-ash">{s.contact}</span>
                  <input className="field" value={form.contact} onChange={set('contact')} dir="ltr" required />
                </label>
                <label className="block">
                  <span className="text-sm text-ash">{s.type}</span>
                  <select className="field" value={form.projectType} onChange={set('projectType')}>
                    {PROJECT_TYPES.map((p) => (
                      <option key={p.en} value={p.en}>
                        {lang === 'ar' ? p.ar : p.en}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-sm text-ash">{s.budget}</span>
                  <input className="field" value={form.budget} onChange={set('budget')} inputMode="numeric" dir="ltr" />
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-sm text-ash">{s.details}</span>
                  <textarea className="field min-h-28 resize-y" value={form.details} onChange={set('details')} placeholder={s.detailsHint} />
                </label>
                <div className="sm:col-span-2">
                  <button type="submit" data-cheer disabled={state === 'sending'} className="btn btn-flame w-full text-lg disabled:opacity-60">
                    {state === 'sending' ? s.sending : s.send}
                  </button>
                  {error && (
                    <p role="alert" className="mt-4 text-[#ff9c8f]">
                      {error}
                    </p>
                  )}
                </div>
              </form>
            </div>
          </div>

          <ul id="socials" className="self-start border-t-2 border-line lg:mt-[calc(var(--book-char)-3rem)]">
            {channels.map(({ href, label, value, Icon }) => (
              <li key={label}>
                <a
                  href={href}
                  target={href.startsWith('mailto') ? undefined : '_blank'}
                  rel="noopener noreferrer"
                  className="group flex items-center gap-4 border-b-2 border-line py-4 transition-colors hover:text-flame"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-line transition-colors group-hover:border-flame">
                    {Icon ? <Icon size={16} /> : <span className="text-sm font-medium">@</span>}
                  </span>
                  <span className="text-sm text-ash">{label}</span>
                  <span className="ms-auto min-w-0 truncate font-medium" dir="ltr">
                    {value}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
