export function formatViews(count: number): string {
  if (count >= 1_000_000) {
    const val = (count / 1_000_000).toFixed(count >= 10_000_000 ? 0 : 1);
    return `${val.replace(/\.0$/, '')} مليون مشاهدة`;
  }
  if (count >= 1_000) {
    const val = (count / 1_000).toFixed(count >= 100_000 ? 0 : 1);
    return `${val.replace(/\.0$/, '')} ألف مشاهدة`;
  }
  return `${count} مشاهدة`;
}

export function formatCompactCount(count: number): string {
  if (count >= 1_000_000) {
    return `${(count / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (count >= 1_000) {
    return `${(count / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return String(Math.max(0, Math.floor(count)));
}

export function formatSubscribers(count: number): string {
  if (count >= 1_000_000) {
    const val = (count / 1_000_000).toFixed(1).replace(/\.0$/, '');
    return `${val} مليون مشترك`;
  }
  if (count >= 1_000) {
    const val = (count / 1_000).toFixed(count >= 100_000 ? 0 : 1).replace(/\.0$/, '');
    return `${val} ألف مشترك`;
  }
  return `${count} مشترك`;
}

export function formatRelativeArabicDate(timestampMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSec < 60) return 'الآن';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return mins === 1 ? 'منذ دقيقة' : `منذ ${mins} د`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return hours === 1 ? 'منذ ساعة' : `منذ ${hours} س`;
  const days = Math.floor(hours / 24);
  if (days < 7) return days === 1 ? 'منذ يوم' : days === 2 ? 'منذ يومين' : `منذ ${days} أيام`;
  const weeks = Math.floor(days / 7);
  if (weeks < 4) return weeks === 1 ? 'منذ أسبوع' : `منذ ${weeks} أسابيع`;
  const months = Math.floor(days / 30);
  if (months < 12) return months === 1 ? 'منذ شهر' : months === 2 ? 'منذ شهرين' : `منذ ${months} أشهر`;
  const years = Math.floor(days / 365);
  return years === 1 ? 'منذ سنة' : `منذ ${years} سنوات`;
}

export function formatTimeSeconds(seconds: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function parseDurationToSeconds(input: string): number {
  const parts = input.trim().split(':').map((p) => Number(p));
  if (parts.some((n) => Number.isNaN(n) || n < 0)) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 1) return parts[0];
  return 0;
}

export interface ChapterMark {
  seconds: number;
  timeLabel: string;
  title: string;
}

export function parseChapters(description: string): ChapterMark[] {
  const lines = description.split('\n');
  const chapters: ChapterMark[] = [];
  const regex = /^\s*(\d{1,2}:\d{2}(?::\d{2})?)\s*[-–—·:]?\s*(.+)$/;
  for (const line of lines) {
    const match = line.match(regex);
    if (match) {
      const timeLabel = match[1];
      const title = match[2].trim();
      if (title) {
        chapters.push({
          timeLabel,
          seconds: parseDurationToSeconds(timeLabel),
          title,
        });
      }
    }
  }
  return chapters;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ع';
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0]}${parts[1][0]}`.slice(0, 2);
}

const AVATAR_COLORS = [
  '#E11D48',
  '#2563EB',
  '#B91C1C',
  '#D97706',
  '#7C3AED',
  '#059669',
  '#DC2626',
  '#4F46E5',
];

export function pickAvatarColor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}
