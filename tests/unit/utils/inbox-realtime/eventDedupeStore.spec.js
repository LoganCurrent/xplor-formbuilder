import {
  createEventDedupeStore,
  DEFAULT_DEDUPE_CAPACITY,
  eventDedupeStore,
} from '@/utils/inbox-realtime/eventDedupeStore';

describe('eventDedupeStore', () => {
  describe('createEventDedupeStore', () => {
    it('defaults capacity to 1000', () => {
      expect(DEFAULT_DEDUPE_CAPACITY).toBe(1000);
    });

    it('detects duplicate event ids', () => {
      const store = createEventDedupeStore();

      store.add('evt-1');
      expect(store.has('evt-1')).toBe(true);

      store.add('evt-1');
      expect(store.has('evt-1')).toBe(true);
    });

    it('returns false for ids that were never added', () => {
      const store = createEventDedupeStore();

      expect(store.has('missing')).toBe(false);
    });

    it('evicts the oldest event id on the 1001st insert', () => {
      const store = createEventDedupeStore();

      for (let i = 0; i < DEFAULT_DEDUPE_CAPACITY; i += 1) {
        store.add(`evt-${i}`);
      }

      expect(store.has('evt-0')).toBe(true);
      expect(store.has(`evt-${DEFAULT_DEDUPE_CAPACITY - 1}`)).toBe(true);

      store.add('evt-new');

      expect(store.has('evt-0')).toBe(false);
      expect(store.has('evt-1')).toBe(true);
      expect(store.has('evt-new')).toBe(true);
      expect(store.has(`evt-${DEFAULT_DEDUPE_CAPACITY - 1}`)).toBe(true);
    });

    it('supports injectable capacity for tests', () => {
      const store = createEventDedupeStore(2);

      store.add('first');
      store.add('second');
      expect(store.has('first')).toBe(true);
      expect(store.has('second')).toBe(true);

      store.add('third');

      expect(store.has('first')).toBe(false);
      expect(store.has('second')).toBe(true);
      expect(store.has('third')).toBe(true);
    });

    it('ignores null, undefined, and empty event ids', () => {
      const store = createEventDedupeStore(2);

      store.add(null);
      store.add(undefined);
      store.add('');

      expect(store.has(null)).toBe(false);
      expect(store.has(undefined)).toBe(false);
      expect(store.has('')).toBe(false);
    });

    it('does not advance FIFO order when re-adding an existing id', () => {
      const store = createEventDedupeStore(2);

      store.add('first');
      store.add('second');
      store.add('first');
      store.add('third');

      expect(store.has('first')).toBe(false);
      expect(store.has('second')).toBe(true);
      expect(store.has('third')).toBe(true);
    });
  });

  describe('eventDedupeStore singleton', () => {
    it('exports a shared store instance', () => {
      expect(eventDedupeStore).toEqual(
        expect.objectContaining({
          has: expect.any(Function),
          add: expect.any(Function),
        })
      );
    });
  });
});
