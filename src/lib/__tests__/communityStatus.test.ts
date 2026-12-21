import {
  isVerifiedCommunity,
  isPendingCommunity,
  isPackJoined,
  DEFAULT_PACK_RULES,
  packDisplayRules,
} from '../communityStatus';

describe('isVerifiedCommunity', () => {
  it('returns true when is_verified is true', () => {
    expect(isVerifiedCommunity({ is_verified: true, is_approved: false, status: 'pending' })).toBe(true);
  });

  it('returns true when is_approved is true', () => {
    expect(isVerifiedCommunity({ is_verified: false, is_approved: true, status: 'pending' })).toBe(true);
  });

  it('returns true when status is "approved"', () => {
    expect(isVerifiedCommunity({ is_verified: false, is_approved: false, status: 'approved' })).toBe(true);
  });

  it('returns false when all conditions are false with status pending', () => {
    expect(isVerifiedCommunity({ is_verified: false, is_approved: false, status: 'pending' })).toBe(false);
  });

  it('returns false when all conditions false with null status', () => {
    expect(isVerifiedCommunity({ is_verified: false, is_approved: false, status: null as any })).toBe(false);
  });
});

describe('isPendingCommunity', () => {
  it('returns false when community is verified (is_verified=true)', () => {
    expect(isPendingCommunity({ is_verified: true, is_approved: false, status: 'pending' })).toBe(false);
  });

  it('returns true when community is not verified', () => {
    expect(isPendingCommunity({ is_verified: false, is_approved: false, status: 'pending' })).toBe(true);
  });
});

describe('isPackJoined', () => {
  it('returns true when joined=true', () => {
    expect(isPackJoined({ joined: true, is_joined: false })).toBe(true);
  });

  it('returns true when is_joined=true', () => {
    expect(isPackJoined({ joined: false, is_joined: true })).toBe(true);
  });

  it('returns false when both false', () => {
    expect(isPackJoined({ joined: false, is_joined: false })).toBe(false);
  });

  it('returns false when both undefined', () => {
    expect(isPackJoined({ joined: undefined, is_joined: undefined })).toBe(false);
  });
});

describe('DEFAULT_PACK_RULES', () => {
  it('is an array with 4 items', () => {
    expect(Array.isArray(DEFAULT_PACK_RULES)).toBe(true);
    expect(DEFAULT_PACK_RULES).toHaveLength(4);
  });

  it('first item contains "kind"', () => {
    expect(DEFAULT_PACK_RULES[0].toLowerCase()).toContain('kind');
  });
});

describe('packDisplayRules', () => {
  it('keeps the basic rules and appends extras', () => {
    expect(packDisplayRules(['Bring water for every dog.'])).toEqual([
      ...DEFAULT_PACK_RULES,
      'Bring water for every dog.',
    ]);
  });
});
