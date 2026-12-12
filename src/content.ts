import type { Lang } from './types';

export const PROFILE = {
  name: 'Anes',
  handle: '@vnd8d',
  email: 'chattivon@gmail.com',
  whatsapp: '+213 555 95 23 79',
  whatsappUrl: 'https://wa.me/213555952379',
  youtubeUrl: 'https://www.youtube.com/@vnd8d',
  twitterUrl: 'https://x.com/vnd8d',
  instagramUrl: 'https://www.instagram.com/vnd8d/',
};

export const PROJECT_TYPES = [
  { en: 'YouTube video', ar: 'فيديو يوتيوب' },
  { en: 'Shorts / Reels', ar: 'شورتس / ريلز' },
  { en: 'Documentary', ar: 'وثائقي' },
  { en: 'Gaming', ar: 'قيمنق' },
  { en: 'Other', ar: 'غير ذلك' },
];

const strings = {
  en: {
    nav: { intro: 'Intro', credits: 'Clients', work: 'Work', process: 'Process', contact: 'Contact', paint: 'Paint' },
    talk: "Let's talk",
    word: 'ANES',
    who: 'Anes, video editor and motion designer',
    headline: ['I turn raw footage', 'into videos people', 'watch to the end.'],
    book: 'Book an edit',
    seeWork: 'See the work',
    charHint: 'Click him, or drag to spin him',
    bookBubble: 'Tell me about your video.',
    bubbles: ["Hey! I'm Anes.", 'Press any clip. I cut it.', 'Drag me. I spin!', 'Need an edit? Hit the gold button.', 'This flame never goes out.'],
    stats: [
      { n: '5+', l: 'years editing' },
      { n: '50M+', l: 'views on my cuts' },
      { n: '100+', l: 'projects delivered' },
    ],
    workTitle: 'The work',
    workLede: 'Vlogs, gaming, stories and documentaries. Press any clip to watch it.',
    watch: 'Watch it',
    reelsTitle: 'Shorts and Reels',
    all: 'All',
    play: 'Play',
    close: 'Close',
    open: 'Open on',
    noWork: 'No clips yet.',
    creditsTitle: 'Worked with',
    openChannel: 'Open the channel',
    endCard: 'Thanks for watching.',
    endLede: 'The next cut could be yours.',
    processTitle: 'From raw to final',
    processLede: 'Every video goes down the same four tracks.',
    toolsTitle: 'What I cut on',
    tools: { main: 'Daily', light: 'Sometimes' },
    steps: [
      { t: 'Footage review', d: 'I watch everything and find the story.' },
      { t: 'The cut', d: 'Hook first. Dead air out. Pace locked.' },
      { t: 'Sound and motion', d: 'SFX, music, text and zooms that hit.' },
      { t: 'Color and delivery', d: 'Graded, mixed, exported. Ready to post.' },
    ],
    contactTitle: ["Let's cut your", 'next video.'],
    contactLede: 'Tell me what you need. I reply on WhatsApp or email.',
    whatsappCta: 'Message me on WhatsApp',
    formTitle: 'Or send the brief here',
    name: 'Name',
    contact: 'Email or WhatsApp',
    type: 'Project',
    budget: 'Budget (USD)',
    details: 'Details',
    detailsHint: 'Length, style, deadline, reference links',
    send: 'Send request',
    sending: 'Sending…',
    sent: 'Request sent. I’ll get back to you soon.',
    sendAnother: 'Send another',
    required: 'Add your name and a way to reach you.',
    failed: 'The request didn’t go through. Try again or use WhatsApp.',
    paintTitle: 'Draw me something',
    paintLede: 'Leave a doodle before you go. It comes straight to me.',
    paintWindow: 'untitled - Paint',
    paintCanvas: 'Drawing canvas',
    paintHint: 'Pick a tool and a colour, then draw.',
    paintUndo: 'Undo',
    paintClear: 'Clear',
    paintAgain: 'Draw another',
    paintName: 'Your name (optional)',
    paintSend: 'Send drawing',
    paintSent: 'Drawing sent. Thank you!',
    paintEmpty: 'Draw something first.',
    paintFailed: 'The drawing was not sent. Try again.',
    paintWait: 'One drawing a minute. You can send again in',
    paintLimit: 'You have sent enough drawings for today. Come back tomorrow.',
    seconds: 's',
    top: 'Back to top',
  },
  ar: {
    nav: { intro: 'البداية', credits: 'العملاء', work: 'الأعمال', process: 'طريقتي', contact: 'تواصل', paint: 'ارسم' },
    talk: 'كلمني',
    word: 'أنـــس',
    who: 'أنس، مونتير وموشن ديزاينر',
    headline: ['أحوّل اللقطات الخام', 'لفيديو ينشاف', 'لآخره.'],
    book: 'اطلب مونتاج',
    seeWork: 'شوف الأعمال',
    charHint: 'اضغط عليه، أو اسحبه يلف',
    bookBubble: 'اكتب لي عن فيديوك.',
    bubbles: ['هلا! أنا أنس.', 'اضغط أي مقطع، كله من مونتاجي.', 'اسحبني وأنا ألف!', 'تبي مونتاج؟ اضغط الزر الذهبي.', 'النار ذي ما تطفي.'],
    stats: [
      { n: '+5', l: 'سنوات مونتاج' },
      { n: '+50M', l: 'مشاهدة على شغلي' },
      { n: '+100', l: 'مشروع مسلّم' },
    ],
    workTitle: 'الأعمال',
    workLede: 'فلوقات، قيمنق، قصص ووثائقيات. اضغط أي مقطع وشوفه.',
    watch: 'شوفه',
    reelsTitle: 'شورتس وريلز',
    all: 'الكل',
    play: 'تشغيل',
    close: 'إغلاق',
    open: 'افتح على',
    noWork: 'ما فيه مقاطع للحين.',
    creditsTitle: 'اشتغلت مع',
    openChannel: 'افتح القناة',
    endCard: 'شكراً على المشاهدة.',
    endLede: 'المونتاج الجاي ممكن يكون لك.',
    processTitle: 'من الخام للنهائي',
    processLede: 'كل فيديو يمشي على نفس الأربع تراكات.',
    toolsTitle: 'البرامج اللي أشتغل عليها',
    tools: { main: 'يومي', light: 'أحياناً' },
    steps: [
      { t: 'مراجعة اللقطات', d: 'أشوف كل شي وألقى القصة.' },
      { t: 'القص', d: 'هوك أول، أشيل الفراغ، وأضبط الإيقاع.' },
      { t: 'صوت وموشن', d: 'مؤثرات، موسيقى، نصوص وزوومات تضرب.' },
      { t: 'تلوين وتسليم', d: 'ملوّن، ممكسج، ومصدّر. جاهز للنشر.' },
    ],
    contactTitle: ['خلنا نمنتج', 'فيديوك الجاي.'],
    contactLede: 'قل لي وش تحتاج. أرد عليك واتساب أو إيميل.',
    whatsappCta: 'راسلني واتساب',
    formTitle: 'أو اكتب طلبك هنا',
    name: 'الاسم',
    contact: 'إيميل أو واتساب',
    type: 'نوع المشروع',
    budget: 'الميزانية (دولار)',
    details: 'التفاصيل',
    detailsHint: 'المدة، الستايل، الموعد، روابط مرجعية',
    send: 'أرسل الطلب',
    sending: 'جاري الإرسال…',
    sent: 'وصلني طلبك. برد عليك قريب.',
    sendAnother: 'طلب جديد',
    required: 'اكتب اسمك ووسيلة تواصل.',
    failed: 'ما انرسل الطلب. جرب مرة ثانية أو راسلني واتساب.',
    paintTitle: 'ارسم لي شي',
    paintLede: 'اترك لي رسمة قبل لا تروح. توصلني على طول.',
    paintWindow: 'untitled - Paint',
    paintCanvas: 'لوحة الرسم',
    paintHint: 'اختر أداة ولون وابدأ ارسم.',
    paintUndo: 'تراجع',
    paintClear: 'امسح',
    paintAgain: 'ارسم ثانية',
    paintName: 'اسمك (اختياري)',
    paintSend: 'أرسل الرسمة',
    paintSent: 'وصلتني رسمتك. شكراً!',
    paintEmpty: 'ارسم شي أول.',
    paintFailed: 'ما انرسلت الرسمة. جرب مرة ثانية.',
    paintWait: 'رسمة وحدة كل دقيقة. تقدر ترسل بعد',
    paintLimit: 'أرسلت رسمات كفاية اليوم. ارجع بكرة.',
    seconds: 'ث',
    top: 'ارجع فوق',
  },
};

export const TOOLS = [
  { short: 'Pr', name: 'Premiere Pro', color: '#ea77ff', bg: '#2d0a3a', light: false },
  { short: 'Ae', name: 'After Effects', color: '#9999ff', bg: '#0a0a3a', light: false },
  { short: 'Ps', name: 'Photoshop', color: '#31a8ff', bg: '#001e36', light: false },
  { short: 'Da', name: 'DaVinci Resolve', color: '#ff6b5b', bg: '#2a0a08', light: true },
];

export type Strings = (typeof strings)['en'];
export const t = (lang: Lang): Strings => strings[lang];

// ---------- text the owner can change from /admin ----------

export interface LangSettings {
  word: string;
  who: string;
  headline: string[];
  stats: { n: string; l: string }[];
  bubbles: string[];
}
export interface SiteSettings {
  character3d: boolean;
  en: LangSettings;
  ar: LangSettings;
  profile: { email: string; whatsapp: string; youtubeUrl: string; twitterUrl: string; instagramUrl: string };
}

const pick = (l: Lang): LangSettings => ({
  word: strings[l].word,
  who: strings[l].who,
  headline: [...strings[l].headline],
  stats: strings[l].stats.map((x) => ({ ...x })),
  bubbles: [...strings[l].bubbles],
});

// What the site says when nothing has been changed in the admin.
export const DEFAULT_SETTINGS: SiteSettings = {
  character3d: true,
  en: pick('en'),
  ar: pick('ar'),
  profile: {
    email: PROFILE.email,
    whatsapp: PROFILE.whatsapp,
    youtubeUrl: PROFILE.youtubeUrl,
    twitterUrl: PROFILE.twitterUrl,
    instagramUrl: PROFILE.instagramUrl,
  },
};

const lines = (v: unknown, max: number) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.trim() !== '').slice(0, max) : []);

// Fills every gap in what the server returned with the default, so a half-saved or empty
// record can never blank the page.
export function mergeSettings(raw: unknown): SiteSettings {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, any>;
  const lang = (l: Lang): LangSettings => {
    const d = DEFAULT_SETTINGS[l];
    const v = (r[l] && typeof r[l] === 'object' ? r[l] : {}) as Record<string, any>;
    const headline = lines(v.headline, 3);
    const bubbles = lines(v.bubbles, 8);
    const stats = Array.isArray(v.stats)
      ? v.stats
          .filter((x: any) => x && typeof x.n === 'string' && x.n.trim() !== '')
          .slice(0, 3)
          .map((x: any) => ({ n: String(x.n), l: typeof x.l === 'string' ? x.l : '' }))
      : [];
    return {
      word: typeof v.word === 'string' && v.word.trim() ? v.word.trim() : d.word,
      who: typeof v.who === 'string' && v.who.trim() ? v.who : d.who,
      headline: headline.length ? headline : d.headline,
      stats: stats.length ? stats : d.stats,
      bubbles: bubbles.length ? bubbles : d.bubbles,
    };
  };
  const p = (r.profile && typeof r.profile === 'object' ? r.profile : {}) as Record<string, any>;
  const dp = DEFAULT_SETTINGS.profile;
  const text = (k: keyof typeof dp) => (typeof p[k] === 'string' && p[k].trim() ? (p[k] as string).trim() : dp[k]);
  const link = (k: keyof typeof dp) => (typeof p[k] === 'string' && /^https:\/\//.test(p[k]) ? (p[k] as string) : dp[k]);
  return {
    character3d: r.character3d !== false,
    en: lang('en'),
    ar: lang('ar'),
    profile: { email: text('email'), whatsapp: text('whatsapp'), youtubeUrl: link('youtubeUrl'), twitterUrl: link('twitterUrl'), instagramUrl: link('instagramUrl') },
  };
}

// Puts the settings into the strings the components read. The caller re-renders afterwards.
export function applySettings(s: SiteSettings) {
  for (const l of ['en', 'ar'] as const) {
    const st = strings[l] as { word: string; who: string; headline: string[]; stats: { n: string; l: string }[]; bubbles: string[] };
    st.word = s[l].word;
    st.who = s[l].who;
    st.headline = s[l].headline;
    st.stats = s[l].stats;
    st.bubbles = s[l].bubbles;
  }
  const digits = s.profile.whatsapp.replace(/\D/g, '');
  Object.assign(PROFILE, {
    email: s.profile.email,
    whatsapp: s.profile.whatsapp,
    whatsappUrl: digits ? `https://wa.me/${digits}` : PROFILE.whatsappUrl,
    youtubeUrl: s.profile.youtubeUrl,
    twitterUrl: s.profile.twitterUrl,
    instagramUrl: s.profile.instagramUrl,
  });
}

const CACHE_KEY = 'site-settings-v1';
export function cachedSettings(): SiteSettings | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? mergeSettings(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}
export function cacheSettings(s: SiteSettings) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(s));
  } catch {
    /* storage unavailable */
  }
}
