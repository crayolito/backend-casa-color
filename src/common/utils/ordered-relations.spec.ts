import {
  idsAfterRemoval,
  primaryAndExtras,
  splitSlugs,
  unifiedCatalogIds,
  unifiedCategoryIds,
} from './ordered-relations';

describe('ordered-relations', () => {
  describe('splitSlugs', () => {
    it('parses comma-separated slugs', () => {
      expect(splitSlugs('a,b,c')).toEqual(['a', 'b', 'c']);
    });

    it('dedupes preserving order', () => {
      expect(splitSlugs('a,b,a')).toEqual(['a', 'b']);
    });

    it('returns empty for blank', () => {
      expect(splitSlugs('')).toEqual([]);
      expect(splitSlugs(null)).toEqual([]);
    });
  });

  describe('unifiedCategoryIds', () => {
    it('principal first then extras', () => {
      expect(
        unifiedCategoryIds({
          categoryId: 1,
          extraCategories: [{ id: 2 }, { id: 3 }],
        }),
      ).toEqual([1, 2, 3]);
    });
  });

  describe('unifiedCatalogIds', () => {
    it('principal first then M:N', () => {
      expect(
        unifiedCatalogIds({
          catalogId: 10,
          catalogs: [{ id: 10 }, { id: 20 }],
        }),
      ).toEqual([10, 20]);
    });
  });

  describe('primaryAndExtras', () => {
    it('splits ordered list', () => {
      expect(primaryAndExtras([5, 6, 7])).toEqual({
        primaryId: 5,
        extraIds: [6, 7],
      });
    });

    it('empty list', () => {
      expect(primaryAndExtras([])).toEqual({
        primaryId: null,
        extraIds: [],
      });
    });
  });

  describe('idsAfterRemoval', () => {
    it('removes id and keeps order', () => {
      expect(idsAfterRemoval([1, 2, 3], 2)).toEqual([1, 3]);
    });
  });
});
