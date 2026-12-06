export interface CaptionSegment {
  type: 'text' | 'hashtag';
  value: string;
  /** Normalized lowercase slug without leading `#`, e.g. `"goldenretriever"` */
  tag?: string;
}

const HASHTAG_TOKEN_REGEX = /(^|[^a-zA-Z0-9_/&])(#[a-zA-Z0-9_]{1,50})/g;

/**
 * Normalizes a raw hashtag string or route parameter (`"#Golden"` or `"golden"`)
 * into a lowercase slug without the leading `#` (`"golden"`), or `null` if invalid.
 */
export function normalizeHashtagSlug(raw?: string | null): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^#+/, '').toLowerCase();
  if (!/^[a-z0-9_]{1,50}$/.test(cleaned)) return null;
  return cleaned;
}

/**
 * Splits a post caption into plain text and tappable `#hashtag` segments.
 */
export function parseCaptionSegments(text?: string | null): CaptionSegment[] {
  if (!text) return [];
  const segments: CaptionSegment[] = [];
  let lastIndex = 0;

  for (const match of text.matchAll(HASHTAG_TOKEN_REGEX)) {
    const matchIndex = match.index ?? 0;
    const prefix = match[1] ?? '';
    const hashtagValue = match[2];
    const tagStart = matchIndex + prefix.length;

    if (tagStart > lastIndex) {
      segments.push({
        type: 'text',
        value: text.slice(lastIndex, tagStart),
      });
    }

    segments.push({
      type: 'hashtag',
      value: hashtagValue,
      tag: hashtagValue.slice(1).toLowerCase(),
    });

    lastIndex = tagStart + hashtagValue.length;
  }

  if (lastIndex < text.length) {
    segments.push({
      type: 'text',
      value: text.slice(lastIndex),
    });
  }

  return segments;
}

/**
 * Checks whether a caption contains a given normalized hashtag slug.
 */
export function captionHasHashtag(caption: string | null | undefined, slug: string): boolean {
  const normalized = normalizeHashtagSlug(slug);
  if (!normalized || !caption) return false;
  return parseCaptionSegments(caption).some(
    (seg) => seg.type === 'hashtag' && seg.tag === normalized,
  );
}
