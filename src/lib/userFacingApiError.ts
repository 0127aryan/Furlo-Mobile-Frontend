const INTERNAL_ERROR_PATTERNS = [
  /rate limiting temporarily unavailable/i,
  /^internal server error$/i,
  /^server error$/i,
];

export function userFacingApiError(message: string, status?: number): string {
  const text = message.trim();
  if (status === 503 || INTERNAL_ERROR_PATTERNS.some((pattern) => pattern.test(text))) {
    return 'Something went wrong. Please try again.';
  }
  return text || 'Something went wrong. Please try again.';
}
