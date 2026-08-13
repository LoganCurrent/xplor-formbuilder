import {
  TIMEFRAME_CATALOG,
  TIMEFRAME_DIRECTION_LABELS,
  getAllowedEntries,
  getCatalogEntry,
  getDirectionChoices,
  getDisplayChoices,
  isInfiniteOperator,
  isRelativeOperator,
  isStaticOperator,
  resolveTimeframeOperator,
} from '@/utils/timeframe-operators';

describe('timeframe-operators', () => {
  describe('getCatalogEntry', () => {
    it('returns the catalog entry for a known operator', () => {
      expect(getCatalogEntry('within_the_next')).toEqual(
        expect.objectContaining({
          operator: 'within_the_next',
          kind: 'relative',
          direction: 'from_now',
        })
      );
    });

    it('returns undefined for an unknown operator', () => {
      expect(getCatalogEntry('not_a_real_operator')).toBeUndefined();
    });

    it('returns the catalog entry for less_than_in_future', () => {
      expect(getCatalogEntry('less_than_in_future')).toEqual(
        expect.objectContaining({
          operator: 'less_than_in_future',
          display: 'less than',
          kind: 'relative',
          direction: 'from_now',
        })
      );
    });

    it('returns the catalog entry for less_than_in_past', () => {
      expect(getCatalogEntry('less_than_in_past')).toEqual(
        expect.objectContaining({
          operator: 'less_than_in_past',
          display: 'less than',
          kind: 'relative',
          direction: 'ago',
        })
      );
    });

    it('returns the catalog entry for greater_than_in_past', () => {
      expect(getCatalogEntry('greater_than_in_past')).toEqual(
        expect.objectContaining({
          operator: 'greater_than_in_past',
          display: 'greater than',
          kind: 'relative',
          direction: 'ago',
        })
      );
    });

    it('returns the catalog entry for greater_than_in_future', () => {
      expect(getCatalogEntry('greater_than_in_future')).toEqual(
        expect.objectContaining({
          operator: 'greater_than_in_future',
          display: 'greater than',
          kind: 'relative',
          direction: 'from_now',
        })
      );
    });
  });

  describe('getAllowedEntries', () => {
    it('filters catalog entries to those in show, preserving catalog order', () => {
      const show = ['after', 'within_the_next', 'before'];
      const allowed = getAllowedEntries(show);

      expect(allowed.map((entry) => entry.operator)).toEqual([
        'within_the_next',
        'before',
        'after',
      ]);
    });

    it('returns an empty array when show is empty', () => {
      expect(getAllowedEntries([])).toEqual([]);
    });

    it('ignores operators not in the catalog', () => {
      expect(getAllowedEntries(['within_the_next', 'bogus'])).toHaveLength(1);
    });
  });

  describe('getDisplayChoices', () => {
    it('deduplicates display labels and sorts them alphabetically', () => {
      const choices = getDisplayChoices([
        'within_the_next',
        'within_the_last',
        'at_least_in_future',
      ]);

      expect(choices).toEqual([
        {
          label: 'greater than or equal to',
          value: 'greater than or equal to',
        },
        { label: 'less than or equal to', value: 'less than or equal to' },
      ]);
    });

    it('skips unknown operators', () => {
      expect(getDisplayChoices(['within_the_next', 'unknown'])).toEqual([
        { label: 'less than or equal to', value: 'less than or equal to' },
      ]);
    });

    it('returns an empty array when show is empty', () => {
      expect(getDisplayChoices([])).toEqual([]);
    });
  });

  describe('getDirectionChoices', () => {
    it('returns direction choices for a display filtered by show', () => {
      const choices = getDirectionChoices('less than or equal to', [
        'within_the_next',
        'within_the_last',
      ]);

      expect(choices).toEqual([
        {
          label: TIMEFRAME_DIRECTION_LABELS.from_now,
          value: 'from_now',
        },
        { label: TIMEFRAME_DIRECTION_LABELS.ago, value: 'ago' },
      ]);
    });

    it('excludes static and infinite operators that have no direction', () => {
      expect(
        getDirectionChoices('before a specific date', ['before', 'after'])
      ).toEqual([]);
    });

    it('only includes directions allowed by show', () => {
      expect(
        getDirectionChoices('less than or equal to', ['within_the_last'])
      ).toEqual([
        { label: TIMEFRAME_DIRECTION_LABELS.ago, value: 'ago' },
      ]);
    });
  });

  describe('resolveTimeframeOperator', () => {
    it('resolves a relative operator when direction is provided', () => {
      expect(
        resolveTimeframeOperator({
          display: 'less than or equal to',
          show: ['within_the_next', 'within_the_last'],
          direction: 'ago',
        })
      ).toBe('within_the_last');
    });

    it('defaults to from_now then ago when direction is omitted', () => {
      expect(
        resolveTimeframeOperator({
          display: 'less than or equal to',
          show: ['within_the_last', 'within_the_next'],
        })
      ).toBe('within_the_next');
    });

    it('honors preferredDirection before the alternate direction', () => {
      expect(
        resolveTimeframeOperator({
          display: 'less than or equal to',
          show: ['within_the_next', 'within_the_last'],
          preferredDirection: 'ago',
        })
      ).toBe('within_the_last');
    });

    it('falls back to the alternate direction when preferred is unavailable', () => {
      expect(
        resolveTimeframeOperator({
          display: 'less than or equal to',
          show: ['within_the_next'],
          preferredDirection: 'ago',
        })
      ).toBe('within_the_next');
    });

    it('returns the first static operator when display has no relative entries', () => {
      expect(
        resolveTimeframeOperator({
          display: 'before a specific date',
          show: ['before', 'after'],
        })
      ).toBe('before');
    });

    it('returns the first infinite operator for infinite displays', () => {
      expect(
        resolveTimeframeOperator({
          display: 'all time',
          show: ['all_time', 'none'],
        })
      ).toBe('all_time');
    });

    it('returns undefined when display is not in show', () => {
      expect(
        resolveTimeframeOperator({
          display: 'less than or equal to',
          show: ['before'],
        })
      ).toBeUndefined();
    });

    it('returns undefined when display is unknown', () => {
      expect(
        resolveTimeframeOperator({
          display: 'not a real display',
          show: TIMEFRAME_CATALOG.map((entry) => entry.operator),
        })
      ).toBeUndefined();
    });
  });

  describe('operator kind helpers', () => {
    it('identifies relative operators', () => {
      expect(isRelativeOperator('within_the_next')).toBe(true);
      expect(isRelativeOperator('before')).toBe(false);
      expect(isRelativeOperator('all_time')).toBe(false);
      expect(isRelativeOperator('unknown')).toBe(false);
    });

    it('identifies static operators', () => {
      expect(isStaticOperator('before')).toBe(true);
      expect(isStaticOperator('within_the_next')).toBe(false);
      expect(isStaticOperator('none')).toBe(false);
      expect(isStaticOperator('unknown')).toBe(false);
    });

    it('identifies infinite operators', () => {
      expect(isInfiniteOperator('all_time')).toBe(true);
      expect(isInfiniteOperator('none')).toBe(true);
      expect(isInfiniteOperator('before')).toBe(false);
      expect(isInfiniteOperator('unknown')).toBe(false);
    });
  });

  describe('exclusive comparison operators', () => {
    const exclusiveShow = [
      'less_than_in_future',
      'less_than_in_past',
      'greater_than_in_past',
      'greater_than_in_future',
      'within_the_next',
      'within_the_last',
    ];

    it('exposes distinct display choices from inclusive operators', () => {
      expect(getDisplayChoices(exclusiveShow)).toEqual([
        { label: 'greater than', value: 'greater than' },
        { label: 'less than', value: 'less than' },
        { label: 'less than or equal to', value: 'less than or equal to' },
      ]);
    });

    it('resolves exclusive operators by display and direction', () => {
      expect(
        resolveTimeframeOperator({
          display: 'less than',
          show: exclusiveShow,
          direction: 'from_now',
        })
      ).toBe('less_than_in_future');
      expect(
        resolveTimeframeOperator({
          display: 'less than',
          show: exclusiveShow,
          direction: 'ago',
        })
      ).toBe('less_than_in_past');
      expect(
        resolveTimeframeOperator({
          display: 'greater than',
          show: exclusiveShow,
          direction: 'ago',
        })
      ).toBe('greater_than_in_past');
      expect(
        resolveTimeframeOperator({
          display: 'greater than',
          show: exclusiveShow,
          direction: 'from_now',
        })
      ).toBe('greater_than_in_future');
    });

    it('filters direction choices to allowed exclusive operators', () => {
      expect(getDirectionChoices('less than', exclusiveShow)).toEqual([
        { label: TIMEFRAME_DIRECTION_LABELS.from_now, value: 'from_now' },
        { label: TIMEFRAME_DIRECTION_LABELS.ago, value: 'ago' },
      ]);
      expect(getDirectionChoices('greater than', exclusiveShow)).toEqual([
        { label: TIMEFRAME_DIRECTION_LABELS.ago, value: 'ago' },
        { label: TIMEFRAME_DIRECTION_LABELS.from_now, value: 'from_now' },
      ]);
    });
  });
});
