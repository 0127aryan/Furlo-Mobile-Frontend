import { isAdminUser } from '../isAdminUser';

describe('isAdminUser', () => {
  it('returns true for {is_admin: true}', () => {
    expect(isAdminUser({ is_admin: true })).toBe(true);
  });

  it('returns true for {is_admin: "true"}', () => {
    expect(isAdminUser({ is_admin: 'true' })).toBe(true);
  });

  it('returns true for {role: "admin"}', () => {
    expect(isAdminUser({ role: 'admin' })).toBe(true);
  });

  it('returns true for {role: "super_admin"}', () => {
    expect(isAdminUser({ role: 'super_admin' })).toBe(true);
  });

  it('returns false for {is_admin: false}', () => {
    expect(isAdminUser({ is_admin: false })).toBe(false);
  });

  it('returns false for {is_admin: "false"}', () => {
    expect(isAdminUser({ is_admin: 'false' })).toBe(false);
  });

  it('returns false for {role: "user"}', () => {
    expect(isAdminUser({ role: 'user' })).toBe(false);
  });

  it('returns false for {is_admin: null}', () => {
    expect(isAdminUser({ is_admin: null })).toBe(false);
  });

  it('returns false for {}', () => {
    expect(isAdminUser({})).toBe(false);
  });

  it('returns false for null', () => {
    expect(isAdminUser(null)).toBe(false);
  });

  it('returns false for undefined', () => {
    expect(isAdminUser(undefined)).toBe(false);
  });

  it('returns false for {is_admin: 1} (not exactly true or "true")', () => {
    expect(isAdminUser({ is_admin: 1 as any })).toBe(false);
  });

  it('returns true for {is_admin: true, role: "user"} - is_admin wins', () => {
    expect(isAdminUser({ is_admin: true, role: 'user' })).toBe(true);
  });
});
