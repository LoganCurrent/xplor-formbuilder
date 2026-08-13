import { getThreadKey } from '@/utils/inboxThread';
import {
  clear,
  get,
  rebuildFromThreadsAndEvents,
  set,
} from '@/utils/inbox-realtime/conversationIdIndex';

describe('conversationIdIndex', () => {
  beforeEach(() => {
    clear();
  });

  describe('set / get', () => {
    it('returns the mapped threadKey on a hit', () => {
      set('conv-1', '+15551112222');

      expect(get('conv-1')).toBe('+15551112222');
    });

    it('returns undefined on a miss', () => {
      expect(get('unknown-conversation')).toBeUndefined();
    });

    it('overwrites an existing mapping', () => {
      set('conv-1', '+15551112222');
      set('conv-1', '+15553334444');

      expect(get('conv-1')).toBe('+15553334444');
    });

    it('ignores null conversationId or threadKey', () => {
      set(null, '+15551112222');
      set('conv-1', null);

      expect(get('conv-1')).toBeUndefined();
    });
  });

  describe('clear', () => {
    it('removes all mappings', () => {
      set('conv-1', '+15551112222');
      set('conv-2', '+15553334444');

      clear();

      expect(get('conv-1')).toBeUndefined();
      expect(get('conv-2')).toBeUndefined();
    });
  });

  describe('rebuildFromThreadsAndEvents', () => {
    const threads = [
      {
        conversation_id: 'conv-thread-1',
        to: '+15551110001',
        contact_id: 101,
      },
      {
        conversation_id: 'conv-thread-2',
        from: '+15551110002',
        contact_id: 102,
      },
      {
        to: '+15551110003',
        contact_id: 103,
      },
    ];

    const events = [
      {
        type: 'message.received',
        event_id: 'evt-1',
        payload: {
          conversation_id: 'conv-event-1',
          to: '+15552220001',
        },
      },
      {
        type: 'conversation.read_updated',
        event_id: 'evt-2',
        payload: {
          conversation_id: 'conv-event-2',
          from: '+15552220002',
        },
      },
      {
        conversation_id: 'conv-bare-payload',
        contact_id: 999,
      },
      {
        type: 'conversation.created',
        event_id: 'evt-3',
        payload: {
          to: '+15552220003',
        },
      },
      {
        type: 'message.created',
        event_id: 'evt-4',
        data: {
          conversation_id: 'conv-data-envelope',
          to: '+15552220004',
        },
      },
    ];

    it('rebuilds from thread and event fixtures', () => {
      rebuildFromThreadsAndEvents(threads, events, getThreadKey);

      expect(get('conv-thread-1')).toBe('+15551110001');
      expect(get('conv-thread-2')).toBe('+15551110002');
      expect(get('conv-event-1')).toBe('+15552220001');
      expect(get('conv-event-2')).toBe('+15552220002');
      expect(get('conv-bare-payload')).toBe(999);
      expect(get('conv-data-envelope')).toBe('+15552220004');
      expect(get('conv-missing')).toBeUndefined();
    });

    it('lets later sources override earlier mappings for the same conversation_id', () => {
      rebuildFromThreadsAndEvents(
        [{ conversation_id: 'conv-shared', to: '+15550000001' }],
        [
          {
            payload: {
              conversation_id: 'conv-shared',
              to: '+15550000002',
            },
          },
        ],
        getThreadKey
      );

      expect(get('conv-shared')).toBe('+15550000002');
    });

    it('merges new entries without clearing prior mappings (F7)', () => {
      set('conv-prior', '+15559999999');

      rebuildFromThreadsAndEvents(
        [{ conversation_id: 'conv-fresh', to: '+15558888888' }],
        [],
        getThreadKey
      );

      expect(get('conv-prior')).toBe('+15559999999');
      expect(get('conv-fresh')).toBe('+15558888888');
    });

    it('overwrites an existing mapping when the same conversation_id is rebuilt', () => {
      set('conv-shared', '+15550000001');

      rebuildFromThreadsAndEvents(
        [{ conversation_id: 'conv-shared', to: '+15550000002' }],
        [],
        getThreadKey
      );

      expect(get('conv-shared')).toBe('+15550000002');
    });

    it('handles nullish thread and event lists without wiping the index', () => {
      set('conv-kept', '+15551110001');

      rebuildFromThreadsAndEvents(null, null, getThreadKey);

      expect(get('conv-kept')).toBe('+15551110001');
      expect(get('conv-thread-1')).toBeUndefined();
    });
  });
});
