export const INTEREST_CATEGORIES = [
  'تقنية وبرمجة',
  'علوم وفضاء',
  'سفر وطبيعة',
  'طبخ ومذاق',
  'فن وخط عربي',
  'هندسة وعمارة',
  'تعليم',
  'بودكاست',
  'ألعاب',
  'رياضة',
  'تاريخ وحضارة',
  'قصص وأفلام',
] as const;

export const ARABIC_CATEGORIES = ['الكل', ...INTEREST_CATEGORIES] as const;

export interface ArabicMemePreset {
  id: string;
  label: string;
  caption: string;
  sub: string;
  bg: string;
  accent: string;
}

export const ARABIC_MEMES: ArabicMemePreset[] = [
  {
    id: 'meme-abdaa',
    label: 'أبدعت والله',
    caption: 'أبدعت والله!',
    sub: 'محتوى من ذهب',
    bg: 'from-emerald-950 via-red-900 to-zinc-950',
    accent: '#34D399',
  },
  {
    id: 'meme-yasater',
    label: 'يا ساتر!',
    caption: 'يا ساتر!',
    sub: 'ما توقعتها صراحة',
    bg: 'from-amber-950 via-orange-900 to-zinc-950',
    accent: '#FBBF24',
  },
  {
    id: 'meme-harfiyan',
    label: 'حرفياً أنا',
    caption: 'حرفياً أنا',
    sub: 'كل يوم نفس القصة',
    bg: 'from-sky-950 via-blue-900 to-zinc-950',
    accent: '#60A5FA',
  },
  {
    id: 'meme-kalam-kabeer',
    label: 'كلام كبير',
    caption: 'كلام كبير',
    sub: 'يسلم لسانك',
    bg: 'from-zinc-900 via-stone-800 to-zinc-950',
    accent: '#F59E0B',
  },
  {
    id: 'meme-ishrah',
    label: 'اشرح أكثر',
    caption: 'اشرح أكثر لو سمحت',
    sub: 'وقفت عند أهم نقطة',
    bg: 'from-indigo-950 via-violet-900 to-zinc-950',
    accent: '#A78BFA',
  },
  {
    id: 'meme-rayiq',
    label: 'رايق جداً',
    caption: 'رايق جداً',
    sub: 'كاسة شاي ومشاهدة هادئة',
    bg: 'from-red-950 via-emerald-900 to-stone-950',
    accent: '#2DD4BF',
  },
  {
    id: 'meme-ash-batal',
    label: 'عاش يا بطل',
    caption: 'عاش يا بطل',
    sub: 'استمر ولا توقف',
    bg: 'from-rose-950 via-red-900 to-zinc-950',
    accent: '#FB7185',
  },
  {
    id: 'meme-la-taaliq',
    label: 'لا تعليق',
    caption: 'لا تعليق...',
    sub: 'الصمت أبلغ هنا',
    bg: 'from-neutral-900 via-zinc-800 to-black',
    accent: '#E4E4E7',
  },
];

export const DEFAULT_BANNER_THEMES = [
  { id: 'emerald-mashrabiya', label: 'زمردي أندلسي' },
  { id: 'amber-oasis', label: 'عنبري صحراوي' },
  { id: 'obsidian-gold', label: 'ليلي مذهّب' },
  { id: 'deep-indigo', label: 'كحلي ليلي' },
  { id: 'cedar-forest', label: 'أرز شامي' },
  { id: 'slate-stone', label: 'حجري هادئ' },
] as const;

export const BANNER_THEME_CLASSES: Record<string, string> = {
  'emerald-mashrabiya': 'from-[#072B27] via-[#0D4A42] to-[#081211]',
  'amber-oasis': 'from-[#2F1A06] via-[#59310B] to-[#120D08]',
  'obsidian-gold': 'from-[#171614] via-[#2A2418] to-[#0A0A0B]',
  'deep-indigo': 'from-[#0C142B] via-[#172852] to-[#090C14]',
  'cedar-forest': 'from-[#0C2417] via-[#183F2A] to-[#0A110D]',
  'slate-stone': 'from-[#181B1F] via-[#272D35] to-[#0D0F12]',
};
