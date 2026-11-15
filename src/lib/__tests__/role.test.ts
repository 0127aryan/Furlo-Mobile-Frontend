import { isLoverPet, roleFromPet } from '../role';

describe('isLoverPet', () => {
  it('returns true for pet_type="lover"', () => {
    expect(isLoverPet({ pet_type: 'lover' } as any)).toBe(true);
  });

  it('returns true for pet_type="LOVER" (case-insensitive)', () => {
    expect(isLoverPet({ pet_type: 'LOVER' } as any)).toBe(true);
  });

  it('returns true for breed="pet lover"', () => {
    expect(isLoverPet({ breed: 'pet lover' } as any)).toBe(true);
  });

  it('returns true for breed="Pet Lover" (case-insensitive)', () => {
    expect(isLoverPet({ breed: 'Pet Lover' } as any)).toBe(true);
  });

  it('returns false for pet_type="dog"', () => {
    expect(isLoverPet({ pet_type: 'dog' } as any)).toBe(false);
  });

  it('returns false for pet_type="cat" with breed="Persian"', () => {
    expect(isLoverPet({ pet_type: 'cat', breed: 'Persian' } as any)).toBe(false);
  });

  it('returns false for null', () => {
    expect(isLoverPet(null)).toBe(false);
  });

  it('returns false for undefined', () => {
    expect(isLoverPet(undefined)).toBe(false);
  });
});

describe('roleFromPet', () => {
  it('returns "lover" for pet_type="lover"', () => {
    expect(roleFromPet({ pet_type: 'lover' } as any)).toBe('lover');
  });

  it('returns "parent" for pet_type="dog"', () => {
    expect(roleFromPet({ pet_type: 'dog' } as any)).toBe('parent');
  });

  it('returns null for null', () => {
    expect(roleFromPet(null)).toBeNull();
  });

  it('returns null for undefined', () => {
    expect(roleFromPet(undefined)).toBeNull();
  });
});
