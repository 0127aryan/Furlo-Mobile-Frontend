import { formatPetDateOfBirth, toIsoDateString, isValidPetDateOfBirth } from '../formatPetDateOfBirth';

describe('formatPetDateOfBirth', () => {
  it('formats 2021-03-10 as 10 March 2021', () => {
    expect(formatPetDateOfBirth('2021-03-10')).toBe('10 March 2021');
  });

  it('formats 2000-01-01 as 1 January 2000', () => {
    expect(formatPetDateOfBirth('2000-01-01')).toBe('1 January 2000');
  });

  it('formats 1999-12-31 as 31 December 1999', () => {
    expect(formatPetDateOfBirth('1999-12-31')).toBe('31 December 1999');
  });

  it('returns invalid string "abc" unchanged', () => {
    expect(formatPetDateOfBirth('abc')).toBe('abc');
  });

  it('does not throw for 2020-13-01 (invalid month)', () => {
    expect(() => formatPetDateOfBirth('2020-13-01')).not.toThrow();
  });
});

describe('toIsoDateString', () => {
  it('formats Jan 5 2024 as 2024-01-05', () => {
    expect(toIsoDateString(new Date(2024, 0, 5))).toBe('2024-01-05');
  });

  it('formats Dec 31 2024 as 2024-12-31', () => {
    expect(toIsoDateString(new Date(2024, 11, 31))).toBe('2024-12-31');
  });

  it('zero-pads month to 2 digits', () => {
    const result = toIsoDateString(new Date(2023, 2, 1)); // March
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(result.split('-')[1]).toBe('03');
  });

  it('zero-pads day to 2 digits', () => {
    const result = toIsoDateString(new Date(2023, 0, 7)); // Jan 7
    expect(result.split('-')[2]).toBe('07');
  });
});

describe('isValidPetDateOfBirth', () => {
  it('returns true for valid date 2020-06-15', () => {
    expect(isValidPetDateOfBirth('2020-06-15')).toBe(true);
  });

  it('returns false for impossible date 2020-02-30', () => {
    expect(isValidPetDateOfBirth('2020-02-30')).toBe(false);
  });

  it('returns false for wrong format 15-06-2020', () => {
    expect(isValidPetDateOfBirth('15-06-2020')).toBe(false);
  });

  it('returns false for invalid month 2020-13-01', () => {
    expect(isValidPetDateOfBirth('2020-13-01')).toBe(false);
  });

  it('returns false for empty string', () => {
    expect(isValidPetDateOfBirth('')).toBe(false);
  });

  it('returns false for "abc"', () => {
    expect(isValidPetDateOfBirth('abc')).toBe(false);
  });

  it('returns false for future date (1 year from today)', () => {
    const future = new Date();
    future.setFullYear(future.getFullYear() + 1);
    const isoDate = `${future.getFullYear()}-${String(future.getMonth() + 1).padStart(2, '0')}-${String(future.getDate()).padStart(2, '0')}`;
    expect(isValidPetDateOfBirth(isoDate)).toBe(false);
  });

  it("returns true for today's date", () => {
    const today = new Date();
    const isoDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    expect(isValidPetDateOfBirth(isoDate)).toBe(true);
  });
});
