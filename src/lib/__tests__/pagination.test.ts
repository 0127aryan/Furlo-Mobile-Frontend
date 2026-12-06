import {
  appendUniqueById,
  dedupeById,
  prependUniqueById,
  paginationFrom,
  pageCount,
  PAGE_SIZE,
} from '../pagination';

describe('dedupeById', () => {
  it('removes duplicate ids while preserving first occurrence order', () => {
    expect(dedupeById([{ id: 'a' }, { id: 'b' }, { id: 'a' }])).toEqual([
      { id: 'a' },
      { id: 'b' },
    ]);
  });

  it('filters out items missing id', () => {
    expect(dedupeById([{ id: '' }, { id: 'x' }, null as any])).toEqual([{ id: 'x' }]);
  });
});

describe('appendUniqueById', () => {
  it('appends to empty array and deduplicates incoming items', () => {
    expect(appendUniqueById([], [{ id: 'a' }, { id: 'a' }])).toEqual([{ id: 'a' }]);
  });

  it('appends unique items', () => {
    const result = appendUniqueById([{ id: 'a' }], [{ id: 'b' }]);
    expect(result).toHaveLength(2);
    expect(result).toEqual([{ id: 'a' }, { id: 'b' }]);
  });

  it('deduplicates items with existing id', () => {
    const result = appendUniqueById([{ id: 'a' }], [{ id: 'a' }]);
    expect(result).toHaveLength(1);
    expect(result).toEqual([{ id: 'a' }]);
  });

  it('handles combination of existing and new items', () => {
    const result = appendUniqueById(
      [{ id: 'a' }, { id: 'b' }],
      [{ id: 'b' }, { id: 'c' }]
    );
    expect(result).toHaveLength(3);
    expect(result).toEqual([{ id: 'a' }, { id: 'b' }, { id: 'c' }]);
  });

  it('filters out invalid items without id', () => {
    const result = appendUniqueById([{ id: 'a' }], [{ id: undefined as any }]);
    expect(result).toHaveLength(1);
    expect(result).toEqual([{ id: 'a' }]);
  });
});

describe('prependUniqueById', () => {
  it('prepends unique item to the front', () => {
    expect(prependUniqueById([{ id: 'b' }], { id: 'a' })).toEqual([{ id: 'a' }, { id: 'b' }]);
  });

  it('does not duplicate an existing item', () => {
    expect(prependUniqueById([{ id: 'a' }, { id: 'b' }], { id: 'b' })).toEqual([
      { id: 'a' },
      { id: 'b' },
    ]);
  });
});

describe('paginationFrom', () => {
  it('returns default pagination for null', () => {
    expect(paginationFrom(null)).toEqual({
      page: 1,
      limit: 10,
      totalCount: 0,
      hasMore: false,
    });
  });

  it('returns default pagination for undefined', () => {
    expect(paginationFrom(undefined)).toEqual({
      page: 1,
      limit: 10,
      totalCount: 0,
      hasMore: false,
    });
  });

  it('calculates hasMore=true when page * limit < totalCount', () => {
    expect(paginationFrom({ page: 2, limit: 5, totalCount: 20 })).toEqual({
      page: 2,
      limit: 5,
      totalCount: 20,
      hasMore: true,
    });
  });

  it('calculates hasMore=false when page * limit >= totalCount', () => {
    expect(paginationFrom({ page: 4, limit: 5, totalCount: 20 })).toEqual({
      page: 4,
      limit: 5,
      totalCount: 20,
      hasMore: false,
    });
  });

  it('respects explicit hasMore=true even when page * limit >= totalCount', () => {
    expect(
      paginationFrom({ hasMore: true, page: 1, limit: 5, totalCount: 5 })
    ).toEqual({
      page: 1,
      limit: 5,
      totalCount: 5,
      hasMore: true,
    });
  });
});

describe('pageCount', () => {
  it('returns 1 for totalCount = 0', () => {
    expect(pageCount(0)).toBe(1);
  });

  it('returns 1 for totalCount = 10 (default limit 10)', () => {
    expect(pageCount(10)).toBe(1);
  });

  it('returns 2 for totalCount = 11 (default limit 10)', () => {
    expect(pageCount(11)).toBe(2);
  });

  it('returns 4 for totalCount = 20 and limit = 5', () => {
    expect(pageCount(20, 5)).toBe(4);
  });

  it('returns 1 for negative totalCount (-1)', () => {
    expect(pageCount(-1)).toBe(1);
  });
});

describe('PAGE_SIZE', () => {
  it('defaults to 10', () => {
    expect(PAGE_SIZE).toBe(10);
  });
});
