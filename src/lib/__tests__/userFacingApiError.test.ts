import { userFacingApiError } from '../userFacingApiError';

describe('userFacingApiError', () => {
  it('hides the internal rate-limit outage message', () => {
    expect(userFacingApiError('Rate limiting temporarily unavailable.', 503)).toBe(
      'Something went wrong. Please try again.',
    );
  });

  it('keeps actionable client errors', () => {
    expect(userFacingApiError('Too many requests. Please wait before trying again.', 429)).toBe(
      'Too many requests. Please wait before trying again.',
    );
  });
});
