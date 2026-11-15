import { formatRelativeTime } from '../formatTime';

describe('formatRelativeTime', () => {
  const now = Date.now();

  function isoSecondsAgo(seconds: number): string {
    return new Date(now - seconds * 1000).toISOString();
  }

  it('returns Just now for 0 seconds ago', () => {
    expect(formatRelativeTime(new Date(now).toISOString())).toBe('Just now');
  });

  it('returns Just now for 30 seconds ago', () => {
    expect(formatRelativeTime(isoSecondsAgo(30))).toBe('Just now');
  });

  it('returns Just now for 59 seconds ago', () => {
    expect(formatRelativeTime(isoSecondsAgo(59))).toBe('Just now');
  });

  it('returns 1m for 60 seconds ago', () => {
    expect(formatRelativeTime(isoSecondsAgo(60))).toBe('1m');
  });

  it('returns 1m for 90 seconds ago', () => {
    expect(formatRelativeTime(isoSecondsAgo(90))).toBe('1m');
  });

  it('returns 2m for 150 seconds ago', () => {
    expect(formatRelativeTime(isoSecondsAgo(150))).toBe('2m');
  });

  it('returns 59m for 3599 seconds ago', () => {
    expect(formatRelativeTime(isoSecondsAgo(3599))).toBe('59m');
  });

  it('returns 1h for 3600 seconds ago', () => {
    expect(formatRelativeTime(isoSecondsAgo(3600))).toBe('1h');
  });

  it('returns 2h for 7200 seconds ago', () => {
    expect(formatRelativeTime(isoSecondsAgo(7200))).toBe('2h');
  });

  it('returns 23h for 86399 seconds ago', () => {
    expect(formatRelativeTime(isoSecondsAgo(86399))).toBe('23h');
  });

  it('returns 1d for 86400 seconds ago', () => {
    expect(formatRelativeTime(isoSecondsAgo(86400))).toBe('1d');
  });

  it('returns 2d for 172800 seconds ago', () => {
    expect(formatRelativeTime(isoSecondsAgo(172800))).toBe('2d');
  });

  it('returns Just now for future date (negative diff < 60)', () => {
    // future date => diff negative => diff < 60
    const future = new Date(now + 30 * 1000).toISOString();
    expect(formatRelativeTime(future)).toBe('Just now');
  });

  it('returns empty string for invalid ISO string "bad"', () => {
    expect(formatRelativeTime('bad')).toBe('');
  });

  it('returns empty string for empty string', () => {
    expect(formatRelativeTime('')).toBe('');
  });

  it('returns empty string for undefined coerced to string', () => {
    expect(formatRelativeTime(undefined as unknown as string)).toBe('');
  });
});
