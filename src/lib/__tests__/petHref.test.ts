import { petHref } from '../petHref';

describe('petHref', () => {
  it('returns /pet/fluffy when username is fluffy', () => {
    expect(petHref({ id: 'abc123', username: 'fluffy' })).toBe('/pet/fluffy');
  });

  it('strips leading @ from username: @fluffy -> /pet/fluffy', () => {
    expect(petHref({ id: 'abc123', username: '@fluffy' })).toBe('/pet/fluffy');
  });

  it('trims whitespace around username: "  fluffy  " -> /pet/fluffy', () => {
    expect(petHref({ id: 'abc123', username: '  fluffy  ' })).toBe('/pet/fluffy');
  });

  it('falls back to /pet/:id when username is null', () => {
    expect(petHref({ id: 'abc123', username: null })).toBe('/pet/abc123');
  });

  it('falls back to /pet/:id when username is empty string', () => {
    expect(petHref({ id: 'abc123', username: '' })).toBe('/pet/abc123');
  });

  it('falls back to /pet/:id when username is undefined', () => {
    expect(petHref({ id: 'abc123', username: undefined })).toBe('/pet/abc123');
  });

  it('falls back to /pet/:id when username is only "@"', () => {
    expect(petHref({ id: 'abc123', username: '@' })).toBe('/pet/abc123');
  });
});
