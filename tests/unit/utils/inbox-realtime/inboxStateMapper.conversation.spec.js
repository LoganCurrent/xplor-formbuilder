import { getThreadKey } from '@/utils/inboxThread';
import * as conversationIdIndex from '@/utils/inbox-realtime/conversationIdIndex';
import {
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

describe('inboxStateMapper conversation handlers', () => {
  beforeEach(() => {
    conversationIdIndex.clear();
    conversationIdIndex.set(CONV_A, THREAD_KEY_A);
    conversationIdIndex.set(CONV_B, THREAD_KEY_B);
  });

  afterEach(() => {
    conversationIdIndex.clear();
  });

  describe('handleConversationReadUpdated', () => {
    it('requests a list refetch when the conversation_id is not indexed', () => {
      const event = {
        type: 'conversation.read_updated',
        payload: {
          conversation_id: 'conv-unknown',
          actor_user_id: OTHER_USER_ID,
          unread: false,
        },
      };

      expect(
        handleConversationReadUpdated(createState(), event, baseContext)
      ).toEqual({
        refetch: 'list',
      });
    });

    it('applies mark-unread for the current user so another tab stays in sync', () => {
      const event = {
        type: 'conversation.read_updated',
        payload: {
          conversation_id: CONV_A,
          actor_user_id: CURRENT_USER_ID,
          unread: true,
        },
      };

      const patch = handleConversationReadUpdated(
        createState(),
        event,
        baseContext
      );

      expect(patch.threads?.[THREAD_KEY_A]?.unread).toBe(true);
      expect(patch.unreadKeys).toEqual([THREAD_KEY_B, THREAD_KEY_A]);
    });

    it('applies live is_read:false payloads for the current user after string coercion', () => {
      const event = {
        type: 'conversation.read_updated',
        data: {
          conversation_id: CONV_A,
          actor_user_id: '42',
          is_read: false,
          read_at: null,
        },
      };

      const patch = handleConversationReadUpdated(createState(), event, {
        ...baseContext,
        currentUserId: 42,
      });

      expect(patch.threads?.[THREAD_KEY_A]?.unread).toBe(true);
      expect(patch.unreadKeys).toEqual([THREAD_KEY_B, THREAD_KEY_A]);
    });

    it('no-ops when the acting tab already applied the same unread state', () => {
      const state = createState({
        threads: {
          ...createState().threads,
          [THREAD_KEY_A]: {
            ...createState().threads[THREAD_KEY_A],
            unread: true,
          },
        },
        unreadKeys: [THREAD_KEY_B, THREAD_KEY_A],
        unreadThreads: {
          ...createState().unreadThreads,
          [THREAD_KEY_A]: { to: THREAD_KEY_A, unread: true },
        },
      });

      const patch = handleConversationReadUpdated(
        state,
        {
          type: 'conversation.read_updated',
          payload: {
            conversation_id: CONV_A,
            actor_user_id: CURRENT_USER_ID,
            is_read: false,
            read_at: null,
          },
        },
        baseContext
      );

      expect(patch).toEqual({});
    });

    it('increments the unread badge for another user marking a thread unread', () => {
      const event = {
        type: 'conversation.read_updated',
        payload: {
          conversation_id: CONV_A,
          actor_user_id: OTHER_USER_ID,
          unread: true,
        },
      };

      const patch = handleConversationReadUpdated(
        createState(),
        event,
        baseContext
      );

      expect(patch.threads?.[THREAD_KEY_A]?.unread).toBe(true);
      expect(patch.unreadKeys).toEqual([THREAD_KEY_B, THREAD_KEY_A]);
      expect(patch.unreadThreads?.[THREAD_KEY_A]).toEqual(
        expect.objectContaining({ unread: true })
      );
    });
  });

  describe('handleConversationUnreadCountUpdated', () => {
    it('syncs the account-level badge without a refetch when the local aggregate matches', () => {
      const event = {
        type: 'conversation.unread_count_updated',
        payload: { unread_count: 1 },
      };

      const patch = handleConversationUnreadCountUpdated(
        createState(),
        event,
        baseContext
      );

      expect(patch).toEqual({ accountUnreadCount: 1 });
      expect(patch.refetch).toBeUndefined();
    });

    it('requests a list refetch when the hint disagrees with the local aggregate beyond tolerance', () => {
      const event = {
        type: 'conversation.unread_count_updated',
        payload: { unread_count: 5 },
      };

      const patch = handleConversationUnreadCountUpdated(
        createState(),
        event,
        baseContext
      );

      expect(patch).toEqual({ accountUnreadCount: 5, refetch: 'list' });
    });

    it('refetches the list when unread_count is null but membership delta is non-zero', () => {
      const event = {
        type: 'conversation.unread_count_updated',
        data: {
          conversation_id: CONV_A,
          unread_count: null,
          unread_membership_delta: 1,
        },
      };

      expect(
        handleConversationUnreadCountUpdated(createState(), event, baseContext)
      ).toEqual({ refetch: 'list' });
    });

    it('suppresses open-thread +1 unread bumps for non-super viewers', () => {
      conversationIdIndex.set(CONV_A, THREAD_KEY_A);
      const event = {
        type: 'conversation.unread_count_updated',
        data: {
          conversation_id: CONV_A,
          unread_count: 2,
          unread_membership_delta: 1,
        },
      };

      expect(
        handleConversationUnreadCountUpdated(createState(), event, {
          ...baseContext,
          openThreadKey: THREAD_KEY_A,
          isSuperUser: false,
        })
      ).toEqual({});
    });

    it('still applies open-thread +1 unread bumps for super users', () => {
      conversationIdIndex.set(CONV_A, THREAD_KEY_A);
      const event = {
        type: 'conversation.unread_count_updated',
        data: {
          conversation_id: CONV_A,
          unread_count: 2,
          unread_membership_delta: 1,
        },
      };

      expect(
        handleConversationUnreadCountUpdated(createState(), event, {
          ...baseContext,
          openThreadKey: THREAD_KEY_A,
          isSuperUser: true,
        })
      ).toEqual({ accountUnreadCount: 2, refetch: 'list' });
    });
  });

  describe('handleConversationSubscriptionUpdated', () => {
    it('marks a matched thread sendable on an open status', () => {
      const state = createState({
        threads: {
          [THREAD_KEY_A]: {
            to: THREAD_KEY_A,
            contact_id: CONTACT_A,
            conversation_id: CONV_A,
            unsubscribed_sms_at: '2026-07-29T10:00:00Z',
          },
        },
      });

      const event = {
        type: 'conversation.subscription_updated',
        payload: {
          contact_id: CONTACT_A,
          conversation_id: CONV_A,
          status: 'open',
        },
      };

      const patch = handleConversationSubscriptionUpdated(
        state,
        event,
        baseContext
      );

      expect(patch.threads?.[THREAD_KEY_A]).toEqual(
        expect.objectContaining({
          subscription_status: 'open',
          unsubscribed_sms_at: null,
        })
      );
    });

    it('marks a matched thread unsendable on a closed status', () => {
      const event = {
        type: 'conversation.subscription_updated',
        payload: {
          contact_id: CONTACT_A,
          conversation_id: CONV_A,
          status: 'closed',
          unsubscribed_sms_at: '2026-07-30T12:00:00Z',
        },
      };

      const patch = handleConversationSubscriptionUpdated(
        createState(),
        event,
        baseContext
      );

      expect(patch.threads?.[THREAD_KEY_A]).toEqual(
        expect.objectContaining({
          subscription_status: 'closed',
          unsubscribed_sms_at: '2026-07-30T12:00:00Z',
        })
      );
    });

    it('prefers the conversationIdIndex over a contact_id shared by multiple threads', () => {
      const SHARED_CONTACT = 999;
      const state = createState({
        threads: {
          [THREAD_KEY_A]: {
            to: THREAD_KEY_A,
            contact_id: SHARED_CONTACT,
            conversation_id: CONV_A,
            unsubscribed_sms_at: null,
          },
          [THREAD_KEY_B]: {
            to: THREAD_KEY_B,
            contact_id: SHARED_CONTACT,
            conversation_id: CONV_B,
            unsubscribed_sms_at: null,
          },
        },
      });

      const event = {
        type: 'conversation.subscription_updated',
        payload: {
          contact_id: SHARED_CONTACT,
          conversation_id: CONV_B,
          status: 'closed',
          updated_at: '2026-07-30T13:00:00Z',
        },
      };

      const patch = handleConversationSubscriptionUpdated(
        state,
        event,
        baseContext
      );

      expect(patch.threads?.[THREAD_KEY_B]).toEqual(
        expect.objectContaining({
          subscription_status: 'closed',
          unsubscribed_sms_at: '2026-07-30T13:00:00Z',
        })
      );
      expect(patch.threads?.[THREAD_KEY_A]).toBeUndefined();
    });

    it('refetches instead of patching when a shared contact_id is ambiguous and the conversation is unindexed', () => {
      const SHARED_CONTACT = 999;
      const state = createState({
        threads: {
          [THREAD_KEY_A]: {
            to: THREAD_KEY_A,
            contact_id: SHARED_CONTACT,
            unsubscribed_sms_at: null,
          },
          [THREAD_KEY_B]: {
            to: THREAD_KEY_B,
            contact_id: SHARED_CONTACT,
            unsubscribed_sms_at: null,
          },
        },
      });

      const event = {
        type: 'conversation.subscription_updated',
        payload: {
          contact_id: SHARED_CONTACT,
          conversation_id: 'conv-unknown',
          status: 'closed',
        },
      };

      expect(
        handleConversationSubscriptionUpdated(state, event, baseContext)
      ).toEqual({ refetch: 'list' });
    });
  });

  describe('mapInboxEvent routing', () => {
    it('routes conversation.unread_count_updated to its handler', () => {
      const event = {
        type: 'conversation.unread_count_updated',
        payload: { unread_count: 1 },
      };

      expect(mapInboxEvent(createState(), event, baseContext)).toEqual({
        accountUnreadCount: 1,
      });
    });
  });
});
