// Verbatim validation bounds synchronized with firebase-blueprint.json

export const BLUEPRINT_LIMITS = {
  idMaxLength: 128,
  idPattern: /^[a-zA-Z0-9_-]+$/,
  handlePattern: /^[a-zA-Z0-9_.-]+$/,
  emailMaxLength: 254,
  channelNameMin: 2,
  channelNameMax: 80,
  handleMin: 2,
  handleMax: 50,
  bioMax: 600,
  videoTitleMin: 2,
  videoTitleMax: 140,
  descriptionMax: 4000,
  categoryMax: 40,
  urlMax: 1000,
  avatarUrlMax: 600,
  durationMax: 16,
  maxTags: 10,
  tagMaxLength: 40,
  commentMin: 1,
  commentMax: 1500,
  playlistTitleMin: 1,
  playlistTitleMax: 100,
  playlistDescriptionMax: 500,
  maxDurationSeconds: 86400,
} as const;

export function sanitizeString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function isSafeMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.length > BLUEPRINT_LIMITS.urlMax) return false;
  return (
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  );
}

export function sanitizeHandle(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^@+/, '')
    .replace(/[^a-zA-Z0-9_.-]/g, '')
    .slice(0, BLUEPRINT_LIMITS.handleMax);
  return cleaned.length >= 2 ? cleaned : 'arabtube_creator';
}

export function sanitizeTags(raw: string): string[] {
  return raw
    .split(/[,،]+/)
    .map((t) => t.trim().slice(0, BLUEPRINT_LIMITS.tagMaxLength))
    .filter(Boolean)
    .slice(0, BLUEPRINT_LIMITS.maxTags);
}

export function isValidFirestoreId(id: string): boolean {
  return (
    id.length >= 1 &&
    id.length <= BLUEPRINT_LIMITS.idMaxLength &&
    BLUEPRINT_LIMITS.idPattern.test(id)
  );
}

export function createSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}-${ts}-${rand}`.slice(0, 64);
}
