import {
  hasPartialPageSelection,
  isEveryRowSelected,
} from '@/store/modules/campaigns.selection';

describe('campaigns.selection', () => {
  const rows = [{ account_id: 1 }, { account_id: 2 }];

  describe('isEveryRowSelected', () => {
    it('returns false when rows is empty', () => {
      expect(isEveryRowSelected([], { 1: true })).toBe(false);
    });

    it('returns false when rows is null or undefined', () => {
      expect(isEveryRowSelected(null, { 1: true })).toBe(false);
      expect(isEveryRowSelected(undefined, { 1: true })).toBe(false);
    });

    it('returns true when every row account_id is selected with true', () => {
      expect(isEveryRowSelected(rows, { 1: true, 2: true })).toBe(true);
    });

    it('returns false when any row is not selected', () => {
      expect(isEveryRowSelected(rows, { 1: true, 2: false })).toBe(false);
      expect(isEveryRowSelected(rows, { 1: true })).toBe(false);
    });

    it('returns false when selectedAccounts is missing', () => {
      expect(isEveryRowSelected(rows, null)).toBe(false);
      expect(isEveryRowSelected(rows, undefined)).toBe(false);
    });
  });

  describe('hasPartialPageSelection', () => {
    it('returns false when rows is empty', () => {
      expect(hasPartialPageSelection([], { 1: true })).toBe(false);
    });

    it('returns false when no rows are selected', () => {
      expect(hasPartialPageSelection(rows, {})).toBe(false);
      expect(hasPartialPageSelection(rows, { 1: false, 2: false })).toBe(false);
    });

    it('returns false when every row is selected', () => {
      expect(hasPartialPageSelection(rows, { 1: true, 2: true })).toBe(false);
    });

    it('returns true when some but not all rows are selected', () => {
      expect(hasPartialPageSelection(rows, { 1: true, 2: false })).toBe(true);
      expect(hasPartialPageSelection(rows, { 1: true })).toBe(true);
    });

    it('treats any truthy selection value as selected for partial checks', () => {
      expect(hasPartialPageSelection(rows, { 1: 'yes', 2: false })).toBe(true);
    });
  });
});
