jest.mock('@/api/client', () => ({ apiFetch: jest.fn() }));
jest.mock('@/constants/petData', () => ({
  BREEDS_BY_PET_TYPE: {
    dogs: ['Labrador Retriever', 'Golden Retriever', 'German Shepherd'],
    cats: ['Persian', 'Siamese'],
    rabbits: ['Holland Lop'],
    birds: ['Budgie'],
    other: ['Other'],
  },
}));

import {
  getPostVerb,
  getPostVerbPlural,
  getCommentVerb,
  getCommentVerbPlural,
  getPetSpecies,
  DEFAULT_POST_VERB,
  DEFAULT_COMMENT_VERB,
} from '../petVerbMap';

describe('getPostVerb', () => {
  it("returns 'Bark' for 'dog'", () => expect(getPostVerb('dog')).toBe('Bark'));
  it("returns 'Bark' for 'dogs'", () => expect(getPostVerb('dogs')).toBe('Bark'));
  it("returns 'Meow' for 'cat'", () => expect(getPostVerb('cat')).toBe('Meow'));
  it("returns 'Meow' for 'cats'", () => expect(getPostVerb('cats')).toBe('Meow'));
  it("returns 'Thump' for 'rabbit'", () => expect(getPostVerb('rabbit')).toBe('Thump'));
  it("returns 'Chirp' for 'bird'", () => expect(getPostVerb('bird')).toBe('Chirp'));
  it("returns 'Bubble' for 'fish'", () => expect(getPostVerb('fish')).toBe('Bubble'));
  it("returns 'Squeak' for 'hamster'", () => expect(getPostVerb('hamster')).toBe('Squeak'));
  it("returns 'Squawk' for 'parrot'", () => expect(getPostVerb('parrot')).toBe('Squawk'));
  it("returns 'Nudge' for 'turtle'", () => expect(getPostVerb('turtle')).toBe('Nudge'));
  it("returns 'Wheek' for 'guinea_pig'", () => expect(getPostVerb('guinea_pig')).toBe('Wheek'));
  it("returns 'Woof' for 'other'", () => expect(getPostVerb('other')).toBe('Woof'));
  it("returns DEFAULT_POST_VERB for null", () => expect(getPostVerb(null)).toBe(DEFAULT_POST_VERB));
  it("returns DEFAULT_POST_VERB for undefined", () => expect(getPostVerb(undefined)).toBe(DEFAULT_POST_VERB));
  it("returns DEFAULT_POST_VERB for ''", () => expect(getPostVerb('')).toBe(DEFAULT_POST_VERB));
  it("returns DEFAULT_POST_VERB for unknown 'DRAGON'", () => expect(getPostVerb('DRAGON')).toBe(DEFAULT_POST_VERB));
});

describe('getPostVerbPlural', () => {
  it("returns 'Bark' for dog, count=1", () => expect(getPostVerbPlural('dog', 1)).toBe('Bark'));
  it("returns 'Barks' for dog, count=2", () => expect(getPostVerbPlural('dog', 2)).toBe('Barks'));
});

describe('getCommentVerb', () => {
  it("returns 'Sniff' with no args", () => expect(getCommentVerb()).toBe('Sniff'));
});

describe('getCommentVerbPlural', () => {
  it("returns 'Sniff' for count=1", () => expect(getCommentVerbPlural(null, 1)).toBe('Sniff'));
  it("returns 'Sniffs' for count=3", () => expect(getCommentVerbPlural(null, 3)).toBe('Sniffs'));
});

describe('getPetSpecies', () => {
  it("returns 'cat' from {species:'cat'}", () => expect(getPetSpecies({ species: 'cat' })).toBe('cat'));
  it("returns 'dog' from {pet_type:'dog'}", () => expect(getPetSpecies({ pet_type: 'dog' })).toBe('dog'));
  it('returns undefined from null', () => expect(getPetSpecies(null)).toBeUndefined());
  it("returns 'dogs' from breed 'Labrador Retriever' via BREEDS_BY_PET_TYPE", () => {
    expect(getPetSpecies({ breed: 'Labrador Retriever' })).toBe('dogs');
  });
});

describe('DEFAULT_POST_VERB', () => {
  it("is 'Bark'", () => expect(DEFAULT_POST_VERB).toBe('Bark'));
});

describe('DEFAULT_COMMENT_VERB', () => {
  it("is 'Sniff'", () => expect(DEFAULT_COMMENT_VERB).toBe('Sniff'));
});
