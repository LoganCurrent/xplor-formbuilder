import { getThreadKey } from '@/utils/inboxThread';
import * as conversationIdIndex from '@/utils/inbox-realtime/conversationIdIndex';
import {
  DEFAULT_UNREAD_COUNT_TOLERANCE,
  handleConversationReadUpdated,
  handleConversationSubscriptionUpdated,
  handleConversationUnreadCountUpdated,
  mapInboxEvent,
} from '@/utils/inbox-realtime/inboxStateMapper';

const CONTACT_A = 101;
const CONTACT_B = 102;
const THREAD_KEY_A = '+15551110001';
const THREAD_KEY_B = '+15551110002';
const CONV_A = 'conv-a';
const CONV_B = 'conv-b';
const CURRENT_USER_ID = 'user-me';
const OTHER_USER_ID = 'user-teammate';

/** @type {import('@/utils/inbox-realtime/inboxStateMapper').InboxMapperContext} */
const baseContext = {
  resolveThreadKey: getThreadKey,
  openThreadKey: null,
  currentUserId: CURRENT_USER_ID,
};

function createState(overrides = {}) {
  return {
    threads: {
      [THREAD_KEY_A]: {
        to: THREAD_KEY_A,
        contact_id: CONTACT_A,
        conversation_id: CONV_A,
        body: 'Hello',
        created_at: '2026-07-30T10:00:00Z',
        unread: false,
        unsubscribed_sms_at: null,
      },
      [THREAD_KEY_B]: {
        to: THREAD_KEY_B,
        contact_id: CONTACT_B,
        conversation_id: CONV_B,
        body: 'Earlier',
        created_at: '2026-07-30T09:00:00Z',
        unread: true,
        unsubscribed_sms_at: null,
      },
    },
    conversation: [],
    unreadKeys: [THREAD_KEY_B],
    unreadThreads: {
      [THREAD_KEY_B]: {
        to: THREAD_KEY_B,
        contact_id: CONTACT_B,
        unread: true,
      },
    },
    ...overrides,
  };
}

describe('inboxStateMapper conversation handlers (extended cases)', () => {
  beforeEach(() => {
    conversationIdIndex.clear();
    conversationIdIndex.set(CONV_A, THREAD_KEY_A);
    conversationIdIndex.set(CONV_B, THREAD_KEY_B);
  });

  afterEach(() => {
    conversationIdIndex.clear();
  });

  describe('handleConversationReadUpdated', () => {
    it('clears the unread badge for another user reading a thread', () => {
      const event = {
        type: 'conversation.read_updated',
        payload: {
          conversation_id: CONV_B,
          actor_user_id: OTHER_USER_ID,
          read: true,
        },
      };

      const patch = handleConversationReadUpdated(
        createState(),
        event,
        baseContext
      );

      expect(patch.threads?.[THREAD_KEY_B]?.unread).toBe(false);
      expect(patch.unreadKeys).toEqual([]);
      expect(patch.unreadThreads?.[THREAD_KEY_B]).toBeUndefined();
    });

    it('defaults to marking the thread read when no hint is present', () => {
      const event = {
        type: 'conversation.read_updated',
        payload: {
          conversation_id: CONV_B,
          actor_user_id: OTHER_USER_ID,
        },
      };

      const patch = handleConversationReadUpdated(
        createState(),
        event,
        baseContext
      );

      expect(patch.threads?.[THREAD_KEY_B]?.unread).toBe(false);
      expect(patch.unreadKeys).toEqual([]);
    });

    it('does not suppress when no currentUserId is provided', () => {
      const event = {
        type: 'conversation.read_updated',
        payload: {
          conversation_id: CONV_A,
          actor_user_id: CURRENT_USER_ID,
          unread: true,
        },
      };

      const patch = handleConversationReadUpdated(createState(), event, {
        ...baseContext,
        currentUserId: null,
      });

      expect(patch.threads?.[THREAD_KEY_A]?.unread).toBe(true);
    });
  });

  describe('handleConversationUnreadCountUpdated', () => {
    it('honors a custom tolerance from context', () => {
      const event = {
        type: 'conversation.unread_count_updated',
        payload: { unread_count: 3 },
      };

      const patch = handleConversationUnreadCountUpdated(createState(), event, {
        ...baseContext,
        unreadCountTolerance: 5,
      });

      expect(patch).toEqual({ accountUnreadCount: 3 });
    });

    it('ignores payloads without a numeric unread_count or membership delta', () => {
      const event = {
        type: 'conversation.unread_count_updated',
        payload: {},
      };

      expect(
        handleConversationUnreadCountUpdated(createState(), event, baseContext)
      ).toEqual({});
    });

    it('exposes a default tolerance of zero', () => {
      expect(DEFAULT_UNREAD_COUNT_TOLERANCE).toBe(0);
    });
  });

  describe('handleConversationSubscriptionUpdated', () => {
    it('preserves an existing opt-out timestamp when a closed status carries no timestamp', () => {
      const state = createState({
        threads: {
          [THREAD_KEY_A]: {
            to: THREAD_KEY_A,
            contact_id: CONTACT_A,
            conversation_id: CONV_A,
            unsubscribed_sms_at: '2026-07-28T08:00:00Z',
          },
        },
      });

      const event = {
        type: 'conversation.subscription_updated',
        payload: {
          contact_id: CONTACT_A,
          conversation_id: CONV_A,
          status: 'closed',
        },
      };

      const patch = handleConversationSubscriptionUpdated(
        state,
        event,
        baseContext
      );

      expect(patch.threads?.[THREAD_KEY_A]).toEqual(
        expect.objectContaining({
          subscription_status: 'closed',
          unsubscribed_sms_at: '2026-07-28T08:00:00Z',
        })
      );
    });

    it('keeps a thread unsendable when a closed status has no timestamp and no prior opt-out', () => {
      const state = createState({
        threads: {
          [THREAD_KEY_A]: {
            to: THREAD_KEY_A,
            contact_id: CONTACT_A,
            conversation_id: CONV_A,
            unsubscribed_sms_at: null,
          },
        },
      });

      const event = {
        type: 'conversation.subscription_updated',
        payload: {
          contact_id: CONTACT_A,
          conversation_id: CONV_A,
          status: 'closed',
        },
      };

      const patch = handleConversationSubscriptionUpdated(
        state,
        event,
        baseContext
      );

      expect(patch.threads?.[THREAD_KEY_A]?.subscription_status).toBe('closed');
      expect(patch.threads?.[THREAD_KEY_A]?.unsubscribed_sms_at).toBeTruthy();
    });

    it('resolves the thread via the conversationIdIndex when contact_id is absent', () => {
      const event = {
        type: 'conversation.subscription_updated',
        payload: {
          conversation_id: CONV_B,
          status: 'closed',
          updated_at: '2026-07-30T13:00:00Z',
        },
      };

      const patch = handleConversationSubscriptionUpdated(
        createState(),
        event,
        baseContext
      );

      expect(patch.threads?.[THREAD_KEY_B]).toEqual(
        expect.objectContaining({
          subscription_status: 'closed',
          unsubscribed_sms_at: '2026-07-30T13:00:00Z',
        })
      );
    });

    it('requests a list refetch when the thread cannot be resolved', () => {
      const event = {
        type: 'conversation.subscription_updated',
        payload: {
          contact_id: 404,
          conversation_id: 'conv-unknown',
          status: 'closed',
        },
      };

      expect(
        handleConversationSubscriptionUpdated(createState(), event, baseContext)
      ).toEqual({ refetch: 'list' });
    });

    it('no-ops on an unrecognized status', () => {
      const event = {
        type: 'conversation.subscription_updated',
        payload: {
          contact_id: CONTACT_A,
          conversation_id: CONV_A,
          status: 'pending',
        },
      };

      expect(
        handleConversationSubscriptionUpdated(createState(), event, baseContext)
      ).toEqual({});
    });
  });

  describe('mapInboxEvent routing', () => {
    it('routes conversation.read_updated to its handler', () => {
      const event = {
        type: 'conversation.read_updated',
        payload: {
          conversation_id: CONV_B,
          actor_user_id: OTHER_USER_ID,
          read: true,
        },
      };

      const patch = mapInboxEvent(createState(), event, baseContext);

      expect(patch.threads?.[THREAD_KEY_B]?.unread).toBe(false);
    });

    it('routes conversation.subscription_updated to its handler', () => {
      const event = {
        type: 'conversation.subscription_updated',
        payload: {
          contact_id: CONTACT_A,
          conversation_id: CONV_A,
          status: 'open',
        },
      };

      const patch = mapInboxEvent(createState(), event, baseContext);

      expect(patch.threads?.[THREAD_KEY_A]?.subscription_status).toBe('open');
    });
  });
});
