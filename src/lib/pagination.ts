export const PAGE_SIZE = 10;

export type PaginationMeta = {
  page: number;
  limit: number;
  totalCount: number;
  hasMore: boolean;
};

export type PageParams = {
  page?: number;
  limit?: number;
};

export function dedupeById<T extends { id: string }>(items: T[]): T[] {
  if (!Array.isArray(items) || items.length === 0) return [];
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    if (!item?.id || seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}

export function appendUniqueById<T extends { id: string }>(prev: T[], next: T[]): T[] {
  if (prev.length === 0) return dedupeById(next);
  const seen = new Set<string>();
  const base: T[] = [];
  for (const item of prev) {
    if (!item?.id || seen.has(item.id)) continue;
    seen.add(item.id);
    base.push(item);
  }
  const extra: T[] = [];
  for (const item of next) {
    if (!item?.id || seen.has(item.id)) continue;
    seen.add(item.id);
    extra.push(item);
  }
  return extra.length ? [...base, ...extra] : base.length === prev.length ? prev : base;
}

export function prependUniqueById<T extends { id: string }>(prev: T[], item: T): T[] {
  const cleanPrev = dedupeById(prev);
  if (!item?.id) return cleanPrev;
  if (cleanPrev.some((existing) => existing.id === item.id)) return cleanPrev;
  return [item, ...cleanPrev];
}

export function paginationFrom(payload?: Partial<PaginationMeta> | null, fallbackLimit = PAGE_SIZE): PaginationMeta {
  const page = Number(payload?.page) || 1;
  const limit = Number(payload?.limit) || fallbackLimit;
  const totalCount = Number(payload?.totalCount) || 0;
  const hasMore =
    typeof payload?.hasMore === 'boolean' ? payload.hasMore : page * limit < totalCount;
  return { page, limit, totalCount, hasMore };
}

export function pageCount(totalCount: number, limit = PAGE_SIZE) {
  return Math.max(1, Math.ceil(Math.max(0, totalCount) / limit));
}
