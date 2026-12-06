import {
  captionHasHashtag,
  normalizeHashtagSlug,
  parseCaptionSegments,
} from '../hashtags';

describe('hashtags helper', () => {
  describe('normalizeHashtagSlug', () => {
    it('normalizes #Tag and bare Tag into lowercase slug', () => {
      expect(normalizeHashtagSlug('#GoldenRetriever')).toBe('goldenretriever');
      expect(normalizeHashtagSlug('Cubbon_Park')).toBe('cubbon_park');
      expect(normalizeHashtagSlug('  ##IndieDogs ')).toBe('indiedogs');
    });

    it('returns null for invalid inputs', () => {
      expect(normalizeHashtagSlug('')).toBeNull();
      expect(normalizeHashtagSlug('#')).toBeNull();
      expect(normalizeHashtagSlug('not valid!')).toBeNull();
      expect(normalizeHashtagSlug(null)).toBeNull();
    });
  });

  describe('parseCaptionSegments', () => {
    it('splits plain text and hashtags while preserving display case', () => {
      expect(
        parseCaptionSegments('Morning zoomies at #CubbonPark with (#Golden_Retriever)!'),
      ).toEqual([
        { type: 'text', value: 'Morning zoomies at ' },
        { type: 'hashtag', value: '#CubbonPark', tag: 'cubbonpark' },
        { type: 'text', value: ' with (' },
        { type: 'hashtag', value: '#Golden_Retriever', tag: 'golden_retriever' },
        { type: 'text', value: ')!' },
      ]);
    });

    it('supports captions starting or ending with hashtags', () => {
      expect(parseCaptionSegments('#PuppyLove is the best #DogsOfBangalore')).toEqual([
        { type: 'hashtag', value: '#PuppyLove', tag: 'puppylove' },
        { type: 'text', value: ' is the best ' },
        { type: 'hashtag', value: '#DogsOfBangalore', tag: 'dogsofbangalore' },
      ]);
    });

    it('ignores URL fragments and mid-word hashes', () => {
      expect(
        parseCaptionSegments('Visit https://furlo.pets/#top or foo#bar then #AdoptDontShop'),
      ).toEqual([
        { type: 'text', value: 'Visit https://furlo.pets/#top or foo#bar then ' },
        { type: 'hashtag', value: '#AdoptDontShop', tag: 'adoptdontshop' },
      ]);
    });

    it('handles empty text safely', () => {
      expect(parseCaptionSegments('')).toEqual([]);
      expect(parseCaptionSegments(undefined)).toEqual([]);
    });
  });

  describe('captionHasHashtag', () => {
    it('detects matching hashtag case-insensitively', () => {
      expect(captionHasHashtag('Walk at #CubbonPark today', 'cubbonpark')).toBe(true);
      expect(captionHasHashtag('Walk at #CubbonPark today', '#CUBBONPARK')).toBe(true);
      expect(captionHasHashtag('Walk at #CubbonPark today', 'indiedogs')).toBe(false);
    });
  });
});
