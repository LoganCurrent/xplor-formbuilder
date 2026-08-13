import { getThreadKey } from '@/utils/inboxThread';
import * as conversationIdIndex from '@/utils/inbox-realtime/conversationIdIndex';
import { stampFanoutReceivedAt } from '@/utils/inbox-realtime/fanoutReceiveTime';
import {
  findMessageIndexByMessageId,
  findThreadKeyByContactId,
  getEventPayload,
  handleMessageCreated,
  handleMessageReceived,
  handleMessageSent,
  handleMessageStatusUpdated,
  insertMessageByCreatedAt,
  isSuccessfulInboxPatch,
  mapInboxEvent,
  parseMessageCreatedAtMs,
  resolveFanoutStartMs,
  resolveThreadKeyForPayload,
  sortConversationByCreatedAt,
} from '@/utils/inbox-realtime/inboxStateMapper';

const CONTACT = 101;
const THREAD = '+15551110001';
const SENTINEL_CONTACT = 'unknown-contact';
const OTHER_THREAD = '+15552220002';
const NEW_PHONE = '+15553330003';
const ACCOUNT_ID = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';

const context = { resolveThreadKey: getThreadKey, openThreadKey: null };

function state(overrides = {}) {
  return {
    threads: {
      [THREAD]: {
        to: THREAD,
        contact_id: CONTACT,
        body: 'Hello',
        created_at: '2026-07-30T10:00:00Z',
      },
    },
    conversation: [],
    unreadKeys: [],
    unreadThreads: {},
    ...overrides,
  };
}

describe('inboxStateMapper message handlers', () => {
  beforeEach(() => {
    conversationIdIndex.clear();
  });

  describe('getEventPayload', () => {
    it('prefers payload over data over the flat frame', () => {
      expect(
        getEventPayload({
          payload: { body: 'from-payload' },
          data: { body: 'from-data' },
          body: 'from-flat',
        }).body
      ).toBe('from-payload');
      expect(
        getEventPayload({
          data: { body: 'from-data' },
          body: 'from-flat',
        }).body
      ).toBe('from-data');
      expect(getEventPayload({ body: 'from-flat' }).body).toBe('from-flat');
    });

    it('normalizes live data-envelope field names for message.created', () => {
      const payload = getEventPayload({
        type: 'message.created',
        event_id: 'evt-1',
        occurred_at: '2026-08-03T12:00:00Z',
        data: {
          conversation_id: 'conv-1',
          message_id: 'msg-out',
          body_preview: 'Outbound preview',
          provider_message_id: 'SM123',
          message_status: 'created',
        },
      });

      expect(payload).toMatchObject({
        conversation_id: 'conv-1',
        message_id: 'msg-out',
        body: 'Outbound preview',
        sid: 'SM123',
        provider_sid: 'SM123',
        created_at: '2026-08-03T12:00:00Z',
        sent_at: '2026-08-03T12:00:00Z',
        status: 'message-created',
      });
      expect(payload.message_status).toBeUndefined();
    });

    it('prefers data.created_at over envelope occurred_at', () => {
      const payload = getEventPayload({
        type: 'message.received',
        occurred_at: '2026-08-03T12:00:05.000Z',
        data: {
          message_id: 'msg-in',
          body_preview: 'Inbound',
          created_at: '2026-08-03T12:00:00.000Z',
        },
      });

      expect(payload.created_at).toBe('2026-08-03T12:00:00.000Z');
      expect(payload.sent_at).toBe('2026-08-03T12:00:05.000Z');
    });

    it('derives sent status from message.sent and keeps payload-wrapped frames working', () => {
      expect(
        getEventPayload({
          type: 'message.sent',
          data: {
            message_id: 'msg-out',
            provider_message_id: 'SM999',
            message_status: 'created',
          },
        })
      ).toMatchObject({
        message_id: 'msg-out',
        sid: 'SM999',
        provider_sid: 'SM999',
        status: 'sent',
      });

      expect(
        getEventPayload({
          type: 'message.created',
          payload: {
            message_id: 'msg-legacy',
            body: 'Legacy',
            status: 'queued',
          },
        })
      ).toMatchObject({
        message_id: 'msg-legacy',
        body: 'Legacy',
        status: 'message-created',
      });
    });

    it('promotes live message.status_updated fields into status and updated_at', () => {
      const payload = getEventPayload({
        type: 'message.status_updated',
        event_id: 'evt-status-1',
        occurred_at: '2026-08-03T12:05:00Z',
        data: {
          conversation_id: 'conv-1',
          message_id: 'msg-out',
          message_status: 'delivered',
          delivery_datetime: '2026-08-03T12:04:30Z',
          provider_message_id: 'SM123',
          error_message: null,
        },
      });

      expect(payload).toMatchObject({
        conversation_id: 'conv-1',
        message_id: 'msg-out',
        status: 'delivered',
        updated_at: '2026-08-03T12:04:30Z',
        sid: 'SM123',
        provider_sid: 'SM123',
      });
      expect(payload.message_status).toBeUndefined();
    });
  });

  it('finds threads by contact_id and messages by message_id', () => {
    const threads = state().threads;
    expect(findThreadKeyByContactId(threads, CONTACT)).toBe(THREAD);
    expect(findThreadKeyByContactId(threads, String(CONTACT))).toBe(THREAD);
    expect(
      findMessageIndexByMessageId(
        [{ message_id: 'a' }, { message_id: 'b' }],
        'b'
      )
    ).toBe(1);
  });

  it('finds messages by _id when message_id is absent', () => {
    expect(
      findMessageIndexByMessageId([{ _id: 'msg-1', body: 'one' }], 'msg-1')
    ).toBe(0);
  });

  describe('resolveThreadKeyForPayload', () => {
    it('prefers unknown phone over shared sentinel contact_id', () => {
      const threads = {
        [OTHER_THREAD]: {
          to: OTHER_THREAD,
          contact_id: SENTINEL_CONTACT,
        },
      };

      expect(
        resolveThreadKeyForPayload(
          { threads },
          { from: NEW_PHONE, contact_id: SENTINEL_CONTACT },
          getThreadKey
        )
      ).toBe(NEW_PHONE);
    });

    it('still resolves outbound events by unique contact_id when from is absent', () => {
      const threads = state().threads;

      expect(
        resolveThreadKeyForPayload(
          { threads },
          { contact_id: CONTACT },
          getThreadKey
        )
      ).toBe(THREAD);
    });

    it('still resolves outbound events by unique contact_id when from is a provider number', () => {
      const threads = state().threads;

      expect(
        resolveThreadKeyForPayload(
          { threads },
          { contact_id: CONTACT, from: '+15559990000' },
          getThreadKey
        )
      ).toBe(THREAD);
    });

    it('resolves an unread-only thread by from / contact_id (F7)', () => {
      const unreadOnly = {
        [THREAD]: {
          to: THREAD,
          from: THREAD,
          contact_id: CONTACT,
          conversation_id: 'conv-unread-only',
          unread: true,
        },
      };

      expect(
        resolveThreadKeyForPayload(
          { threads: {}, unreadThreads: unreadOnly },
          { from: THREAD, contact_id: CONTACT },
          getThreadKey
        )
      ).toBe(THREAD);
    });

    it('resolves via conversationIdIndex when the thread exists only in unreadThreads (F7)', () => {
      conversationIdIndex.set('conv-unread-only', THREAD);

      expect(
        resolveThreadKeyForPayload(
          {
            threads: {},
            unreadThreads: {
              [THREAD]: {
                to: THREAD,
                contact_id: CONTACT,
                conversation_id: 'conv-unread-only',
                unread: true,
              },
            },
          },
          { conversation_id: 'conv-unread-only', contact_id: CONTACT },
          getThreadKey
        )
      ).toBe(THREAD);
    });

    it('does not resolve an indexed key absent from both threads and unreadThreads', () => {
      conversationIdIndex.set('conv-stale', THREAD);

      expect(
        resolveThreadKeyForPayload(
          { threads: {}, unreadThreads: {} },
          { conversation_id: 'conv-stale' },
          getThreadKey
        )
      ).toBeUndefined();
    });

    it('prefers conversationIdIndex over a contact_id shared across All and Unread', () => {
      const SHARED_CONTACT = 999;
      conversationIdIndex.set('conv-all', OTHER_THREAD);

      expect(
        resolveThreadKeyForPayload(
          {
            threads: {
              [OTHER_THREAD]: {
                to: OTHER_THREAD,
                contact_id: SHARED_CONTACT,
                conversation_id: 'conv-all',
              },
            },
            unreadThreads: {
              [THREAD]: {
                to: THREAD,
                contact_id: SHARED_CONTACT,
                conversation_id: 'conv-unread',
                unread: true,
              },
            },
          },
          { conversation_id: 'conv-all', contact_id: SHARED_CONTACT },
          getThreadKey
        )
      ).toBe(OTHER_THREAD);
    });
  });

  it('matches message ids across string and number types', () => {
    expect(findMessageIndexByMessageId([{ _id: 42, body: 'one' }], '42')).toBe(
      0
    );
  });

  describe('handleMessageReceived', () => {
    const event = {
      type: 'message.received',
      payload: {
        conversation_id: 'conv-1',
        contact_id: CONTACT,
        message_id: 'msg-1',
        body: 'Inbound',
        to: THREAD,
        created_at: '2026-07-30T11:00:00Z',
      },
    };

    it('updates index, preview, and unread when thread is closed', () => {
      const patch = handleMessageReceived(state(), event, context);

      expect(patch.conversationIdIndex).toEqual([
        { conversationId: 'conv-1', threadKey: THREAD },
      ]);
      expect(patch.threads[THREAD]).toMatchObject({
        body: 'Inbound',
        unread: true,
      });
      expect(patch.unreadKeys).toEqual([THREAD]);
    });

    it('updates an unread-only thread live without refetching (F7)', () => {
      conversationIdIndex.set('conv-1', THREAD);

      const patch = handleMessageReceived(
        state({
          threads: {},
          unreadKeys: [THREAD],
          unreadThreads: {
            [THREAD]: {
              to: THREAD,
              contact_id: CONTACT,
              conversation_id: 'conv-1',
              body: 'Older unread',
              created_at: '2026-07-30T10:00:00Z',
              unread: true,
            },
          },
        }),
        event,
        context
      );

      expect(patch.refetch).toBeUndefined();
      expect(patch.threads).toBeUndefined();
      expect(patch.unreadThreads?.[THREAD]).toMatchObject({
        body: 'Inbound',
        unread: true,
      });
      expect(patch.unreadKeys).toEqual([THREAD]);
    });

    it('preserves conversationIdIndex when thread is missing and refetch is needed', () => {
      const patch = handleMessageReceived(
        state({ threads: {} }),
        {
          type: 'message.received',
          payload: {
            conversation_id: 'conv-new',
            message_id: 'msg-1',
            body: 'Inbound',
            to: THREAD,
            created_at: '2026-07-30T11:00:00Z',
          },
        },
        context
      );

      expect(patch).toEqual({
        refetch: 'list',
        conversationIdIndex: [
          { conversationId: 'conv-new', threadKey: THREAD },
        ],
      });
    });

    it('refetches list + open conversation when unresolved and a thread is open', () => {
      const patch = handleMessageReceived(
        state({ threads: {} }),
        {
          type: 'message.received',
          payload: {
            conversation_id: 'conv-new',
            message_id: 'msg-1',
            body: 'Inbound',
            to: THREAD,
            created_at: '2026-07-30T11:00:00Z',
          },
        },
        { ...context, openThreadKey: OTHER_THREAD }
      );

      expect(patch).toEqual({
        refetch: ['list', 'conversation'],
        conversationIdIndex: [
          { conversationId: 'conv-new', threadKey: THREAD },
        ],
      });
    });

    it('refetches instead of binding a new phone to a shared sentinel thread', () => {
      const patch = handleMessageReceived(
        state({
          threads: {
            [OTHER_THREAD]: {
              to: OTHER_THREAD,
              contact_id: SENTINEL_CONTACT,
              body: 'Existing unknown',
              created_at: '2026-07-30T10:00:00Z',
            },
          },
        }),
        {
          type: 'message.received',
          payload: {
            conversation_id: 'conv-new-phone',
            contact_id: SENTINEL_CONTACT,
            message_id: 'msg-new',
            body: 'New unknown inbound',
            from: NEW_PHONE,
            created_at: '2026-07-30T11:00:00Z',
          },
        },
        context
      );

      expect(patch).toEqual({
        refetch: 'list',
        conversationIdIndex: [
          { conversationId: 'conv-new-phone', threadKey: NEW_PHONE },
        ],
      });
    });

    it('does not insert duplicate when REST _id type differs from event message_id', () => {
      const patch = handleMessageReceived(
        state({
          conversation: [{ _id: 9001, body: 'Existing', from: THREAD }],
        }),
        {
          type: 'message.received',
          payload: {
            conversation_id: 'conv-1',
            contact_id: CONTACT,
            message_id: '9001',
            body: 'Inbound',
            to: THREAD,
            created_at: '2026-07-30T11:00:00Z',
          },
        },
        { ...context, openThreadKey: THREAD }
      );

      expect(patch.conversation).toBeUndefined();
    });

    it('does not insert duplicate when REST row only has _id', () => {
      const patch = handleMessageReceived(
        state({
          conversation: [{ _id: 'msg-1', body: 'Existing', from: THREAD }],
        }),
        event,
        { ...context, openThreadKey: THREAD }
      );

      expect(patch.conversation).toBeUndefined();
    });

    it('does not mark unread and inserts message when thread is open', () => {
      const patch = handleMessageReceived(state(), event, {
        ...context,
        openThreadKey: THREAD,
      });

      expect(patch.unreadKeys).toBeUndefined();
      expect(patch.refetch).toBe('conversation');
      expect(patch.conversation).toEqual([
        expect.objectContaining({
          message_id: 'msg-1',
          _id: 'msg-1',
          from: THREAD,
          body: 'Inbound',
        }),
      ]);
    });

    it('clears unreadKeys and unreadThreads when message arrives on open thread', () => {
      const patch = handleMessageReceived(
        state({
          unreadKeys: [THREAD],
          unreadThreads: { [THREAD]: { to: THREAD, unread: true } },
        }),
        event,
        { ...context, openThreadKey: THREAD }
      );

      expect(patch.unreadKeys).toEqual([]);
      expect(patch.unreadThreads).toEqual({});
      expect(patch.threads[THREAD].unread).toBeUndefined();
      expect(patch.refetch).toBe('conversation');
    });

    it('preserves unread for super admins when message arrives on open thread', () => {
      const patch = handleMessageReceived(
        state({
          unreadKeys: [THREAD],
          unreadThreads: { [THREAD]: { to: THREAD, unread: true } },
          threads: {
            [THREAD]: {
              to: THREAD,
              contact_id: CONTACT,
              body: 'Hello',
              created_at: '2026-07-30T10:00:00Z',
              unread: true,
            },
          },
        }),
        event,
        { ...context, openThreadKey: THREAD, isSuperUser: true }
      );

      expect(patch.unreadKeys).toEqual([THREAD]);
      expect(patch.unreadThreads?.[THREAD]?.unread).toBe(true);
      expect(patch.threads[THREAD].unread).toBe(true);
      expect(patch.refetch).toBeUndefined();
    });

    it('marks unread for super admins when inbound arrives on open read thread', () => {
      const patch = handleMessageReceived(
        state({
          threads: {
            [THREAD]: {
              to: THREAD,
              contact_id: CONTACT,
              body: 'Hello',
              created_at: '2026-07-30T10:00:00Z',
              unread: false,
            },
          },
        }),
        event,
        { ...context, openThreadKey: THREAD, isSuperUser: true }
      );

      expect(patch.unreadKeys).toEqual([THREAD]);
      expect(patch.threads[THREAD].unread).toBe(true);
    });

    it('ignores stale preview updates from older events', () => {
      const patch = handleMessageReceived(
        state({
          threads: {
            [THREAD]: {
              to: THREAD,
              contact_id: CONTACT,
              body: 'Newer preview',
              created_at: '2026-07-30T12:00:00Z',
              unread: false,
            },
          },
        }),
        event,
        context
      );

      expect(patch.threads).toBeUndefined();
      expect(patch.unreadKeys).toBeUndefined();
      expect(patch.unreadThreads).toBeUndefined();
    });

    it('inserts messages in created_at order in open conversation', () => {
      const patch = handleMessageReceived(
        state({
          conversation: [
            {
              message_id: 'msg-2',
              _id: 'msg-2',
              body: 'Later',
              created_at: '2026-07-30T12:00:00Z',
              from: THREAD,
            },
          ],
        }),
        event,
        { ...context, openThreadKey: THREAD }
      );

      expect(patch.conversation.map((message) => message.message_id)).toEqual([
        'msg-1',
        'msg-2',
      ]);
    });

    it('appends ISO fanout messages after naive REST timestamps (UTC-normalized)', () => {
      const conversation = [
        {
          message_id: 'msg-rest',
          body: 'Older REST',
          created_at: '2026-08-10 19:00:00',
        },
      ];
      const next = insertMessageByCreatedAt(conversation, {
        message_id: 'msg-ws',
        body: 'New WS',
        created_at: '2026-08-10T19:00:05.000Z',
      });

      expect(next.map((message) => message.message_id)).toEqual([
        'msg-rest',
        'msg-ws',
      ]);
      expect(parseMessageCreatedAtMs('2026-08-10 19:00:00')).toBe(
        Date.parse('2026-08-10T19:00:00.000Z')
      );
    });

    it('re-sorts after merge updates created_at on an existing row', () => {
      const sorted = sortConversationByCreatedAt([
        {
          message_id: 'msg-new',
          body: 'Was inserted early',
          created_at: '2026-08-10T19:00:05.000Z',
        },
        {
          message_id: 'msg-old',
          body: 'Older',
          created_at: '2026-08-10 19:00:00',
        },
      ]);

      expect(sorted.map((message) => message.message_id)).toEqual([
        'msg-old',
        'msg-new',
      ]);
    });

    it('still inserts into open conversation when preview is stale', () => {
      const patch = handleMessageReceived(
        state({
          threads: {
            [THREAD]: {
              to: THREAD,
              contact_id: CONTACT,
              body: 'Newer outbound preview',
              created_at: '2026-07-30T12:00:00Z',
            },
          },
        }),
        event,
        { ...context, openThreadKey: THREAD }
      );

      expect(patch.threads[THREAD].body).toBe('Newer outbound preview');
      expect(patch.threads[THREAD].unread).toBeUndefined();
      expect(patch.conversation).toEqual([
        expect.objectContaining({
          message_id: 'msg-1',
          _id: 'msg-1',
          body: 'Inbound',
        }),
      ]);
    });

    it('clears unread on open thread even when preview is stale', () => {
      const patch = handleMessageReceived(
        state({
          unreadKeys: [THREAD],
          unreadThreads: { [THREAD]: { to: THREAD, unread: true } },
          threads: {
            [THREAD]: {
              to: THREAD,
              contact_id: CONTACT,
              body: 'Newer outbound preview',
              created_at: '2026-07-30T12:00:00Z',
              unread: true,
            },
          },
        }),
        event,
        { ...context, openThreadKey: THREAD }
      );

      expect(patch.unreadKeys).toEqual([]);
      expect(patch.unreadThreads).toEqual({});
      expect(patch.threads[THREAD].unread).toBeUndefined();
      expect(patch.refetch).toBe('conversation');
    });

    it('does not mutate snapshot threads when preview is stale', () => {
      const snapshot = state({
        threads: {
          [THREAD]: {
            to: THREAD,
            contact_id: CONTACT,
            body: 'Newer preview',
            created_at: '2026-07-30T12:00:00Z',
            unread: false,
          },
        },
      });
      const threadBefore = snapshot.threads[THREAD];

      handleMessageReceived(snapshot, event, context);

      expect(snapshot.threads[THREAD]).toBe(threadBefore);
      expect(snapshot.threads[THREAD].unread).toBe(false);
    });
  });

  describe('handleMessageCreated', () => {
    it('returns refetch when thread is missing from local state', () => {
      const patch = handleMessageCreated(
        state({ threads: {} }),
        {
          type: 'message.created',
          payload: {
            conversation_id: 'conv-new',
            message_id: 'msg-out',
            body: 'Outbound',
            to: THREAD,
            created_at: '2026-07-30T11:05:00Z',
          },
        },
        context
      );

      expect(patch).toEqual({
        refetch: 'list',
        conversationIdIndex: [
          { conversationId: 'conv-new', threadKey: THREAD },
        ],
      });
    });

    it('inserts outbound message by message_id in the open conversation', () => {
      const patch = handleMessageCreated(
        state(),
        {
          type: 'message.created',
          payload: {
            conversation_id: 'conv-1',
            contact_id: CONTACT,
            message_id: 'msg-out',
            body: 'Outbound',
            status: 'queued',
          },
        },
        { ...context, openThreadKey: THREAD }
      );

      expect(patch.conversation).toEqual([
        expect.objectContaining({
          message_id: 'msg-out',
          body: 'Outbound',
          status: 'message-created',
        }),
      ]);
      expect(patch.conversation[0]).not.toHaveProperty('from');
    });

    it('routes via conversationIdIndex and upserts a normalized data envelope', () => {
      conversationIdIndex.set('conv-1', THREAD);

      const patch = handleMessageCreated(
        state({
          conversation: [
            {
              message_id: 'msg-out',
              body: 'Optimistic',
              status: 'queued',
            },
          ],
        }),
        {
          type: 'message.created',
          event_id: 'evt-created-1',
          occurred_at: '2026-08-03T12:00:00Z',
          data: {
            conversation_id: 'conv-1',
            message_id: 'msg-out',
            body_preview: 'Live outbound',
            provider_message_id: 'SM123',
            message_status: 'created',
          },
        },
        { ...context, openThreadKey: THREAD }
      );

      expect(patch.threads[THREAD]).toMatchObject({
        body: 'Live outbound',
        created_at: '2026-08-03T12:00:00Z',
      });
      expect(patch.conversation).toHaveLength(1);
      expect(patch.conversation[0]).toMatchObject({
        message_id: 'msg-out',
        body: 'Live outbound',
        sid: 'SM123',
        provider_sid: 'SM123',
        // Optimistic queued outranks message-created.
        status: 'queued',
        created_at: '2026-08-03T12:00:00Z',
      });
    });

    it('refetches when conversation_id is unknown to the session index', () => {
      const patch = handleMessageCreated(
        state(),
        {
          type: 'message.created',
          data: {
            conversation_id: 'conv-unknown',
            message_id: 'msg-out',
            body_preview: 'Orphan outbound',
          },
        },
        context
      );

      expect(patch).toEqual({ refetch: 'list' });
    });

    it('refetches list + open conversation when unresolved and a thread is open', () => {
      const patch = handleMessageCreated(
        state(),
        {
          type: 'message.created',
          data: {
            conversation_id: 'conv-unknown',
            message_id: 'msg-out',
            body_preview: 'Orphan outbound',
          },
        },
        { ...context, openThreadKey: THREAD }
      );

      expect(patch).toEqual({ refetch: ['list', 'conversation'] });
    });

    it('preserves conversationIdIndex when unresolved with an open thread', () => {
      const patch = handleMessageCreated(
        state({ threads: {} }),
        {
          type: 'message.created',
          payload: {
            conversation_id: 'conv-new',
            message_id: 'msg-out',
            body: 'Outbound',
            to: THREAD,
            created_at: '2026-07-30T11:05:00Z',
          },
        },
        { ...context, openThreadKey: OTHER_THREAD }
      );

      expect(patch).toEqual({
        refetch: ['list', 'conversation'],
        conversationIdIndex: [
          { conversationId: 'conv-new', threadKey: THREAD },
        ],
      });
    });

    it('emits structured outboundEcho metadata for the optimistic-send service', () => {
      const patch = handleMessageCreated(
        state(),
        {
          type: 'message.created',
          occurred_at: '2026-08-03T12:00:00Z',
          data: {
            conversation_id: 'conv-1',
            contact_id: CONTACT,
            message_id: 'msg-out',
            body_preview: 'Echo body',
          },
        },
        { ...context, openThreadKey: OTHER_THREAD }
      );

      expect(patch.outboundEcho).toEqual({
        type: 'created',
        threadKey: THREAD,
        messageId: 'msg-out',
        body: 'Echo body',
        createdAt: '2026-08-03T12:00:00Z',
      });
      // Off-thread echo: list preview only, no conversation patch.
      expect(patch.conversation).toBeUndefined();
    });

    it('clears the pending flag when the created echo merges into the re-keyed row', () => {
      const patch = handleMessageCreated(
        state({
          conversation: [
            {
              message_id: 'msg-out',
              body: 'Optimistic',
              status: 'created',
              pending: true,
            },
          ],
        }),
        {
          type: 'message.created',
          occurred_at: '2026-08-03T12:00:00Z',
          data: {
            conversation_id: 'conv-1',
            contact_id: CONTACT,
            message_id: 'msg-out',
            body_preview: 'Optimistic',
            provider_message_id: 'SM123',
          },
        },
        { ...context, openThreadKey: THREAD }
      );

      expect(patch.conversation).toHaveLength(1);
      expect(patch.conversation[0]).not.toHaveProperty('pending');
      expect(patch.outboundEcho).toMatchObject({
        type: 'created',
        messageId: 'msg-out',
      });
      expect(patch.outboundEcho).not.toHaveProperty('adoptedPendingId');
    });

    it('adopts a pending placeholder when the echo lands before POST re-key', () => {
      const patch = handleMessageCreated(
        state({
          conversation: [
            {
              _id: 'pending-uuid-1',
              message_id: 'pending-uuid-1',
              body: 'Optimistic',
              created_at: '2026-08-03T11:59:59Z',
              pending: true,
            },
          ],
        }),
        {
          type: 'message.created',
          occurred_at: '2026-08-03T12:00:00Z',
          data: {
            conversation_id: 'conv-1',
            contact_id: CONTACT,
            message_id: 'msg-real-1',
            body_preview: 'Optimistic',
            provider_message_id: 'SM123',
          },
        },
        { ...context, openThreadKey: THREAD }
      );

      // No duplicate row: the placeholder is re-keyed in place.
      expect(patch.conversation).toHaveLength(1);
      expect(patch.conversation[0]).toMatchObject({
        _id: 'msg-real-1',
        message_id: 'msg-real-1',
        body: 'Optimistic',
        sid: 'SM123',
      });
      expect(patch.conversation[0]).not.toHaveProperty('pending');
      expect(patch.outboundEcho.adoptedPendingId).toBe('pending-uuid-1');
    });

    it('adopts the oldest matching placeholder when same-body sends are in flight', () => {
      const patch = handleMessageCreated(
        state({
          conversation: [
            {
              _id: 'pending-first',
              message_id: 'pending-first',
              body: 'Same body',
              created_at: '2026-08-03T11:59:58Z',
              pending: true,
            },
            {
              _id: 'pending-second',
              message_id: 'pending-second',
              body: 'Same body',
              created_at: '2026-08-03T11:59:59Z',
              pending: true,
            },
          ],
        }),
        {
          type: 'message.created',
          occurred_at: '2026-08-03T12:00:00Z',
          data: {
            conversation_id: 'conv-1',
            contact_id: CONTACT,
            message_id: 'msg-real-1',
            body_preview: 'Same body',
          },
        },
        { ...context, openThreadKey: THREAD }
      );

      expect(patch.conversation).toHaveLength(2);
      expect(patch.outboundEcho.adoptedPendingId).toBe('pending-first');
      expect(
        findMessageIndexByMessageId(patch.conversation, 'pending-second')
      ).toBeGreaterThanOrEqual(0);
    });

    it('inserts a new row when no placeholder matches the echo body', () => {
      const patch = handleMessageCreated(
        state({
          conversation: [
            {
              _id: 'pending-uuid-1',
              message_id: 'pending-uuid-1',
              body: 'Different body',
              created_at: '2026-08-03T11:59:59Z',
              pending: true,
            },
          ],
        }),
        {
          type: 'message.created',
          occurred_at: '2026-08-03T12:00:00Z',
          data: {
            conversation_id: 'conv-1',
            contact_id: CONTACT,
            message_id: 'msg-real-1',
            body_preview: 'Unrelated outbound',
          },
        },
        { ...context, openThreadKey: THREAD }
      );

      expect(patch.conversation).toHaveLength(2);
      expect(patch.outboundEcho).not.toHaveProperty('adoptedPendingId');
    });

    it('inserts an other-tab outbound with full body_preview (no pending marker)', () => {
      const patch = handleMessageCreated(
        state({ conversation: [] }),
        {
          type: 'message.created',
          occurred_at: '2026-08-03T12:00:00Z',
          data: {
            conversation_id: 'conv-1',
            contact_id: CONTACT,
            message_id: 'msg-other-tab',
            body_preview: 'Hello from the other tab',
            provider_message_id: 'SM999',
            message_status: 'created',
          },
        },
        { ...context, openThreadKey: THREAD }
      );

      expect(patch.conversation).toEqual([
        expect.objectContaining({
          message_id: 'msg-other-tab',
          body: 'Hello from the other tab',
          status: 'message-created',
          sid: 'SM999',
        }),
      ]);
      expect(patch.conversation[0]).not.toHaveProperty('pending');
      expect(patch.conversation[0]).not.toHaveProperty('from');
      expect(patch.threads[THREAD]).toMatchObject({
        body: 'Hello from the other tab',
        created_at: '2026-08-03T12:00:00Z',
      });
    });

    it('updates Unread preview for other-tab outbound without newly marking unread', () => {
      const unreadPreview = {
        to: THREAD,
        contact_id: CONTACT,
        body: 'Earlier unread preview',
        created_at: '2026-07-30T10:00:00Z',
        unread: true,
      };
      const patch = handleMessageCreated(
        state({
          conversation: [],
          unreadKeys: [THREAD],
          unreadThreads: { [THREAD]: unreadPreview },
          // All list lacks unread:true — Unread merge must not drop it.
          threads: {
            [THREAD]: {
              to: THREAD,
              contact_id: CONTACT,
              body: 'Hello',
              created_at: '2026-07-30T10:00:00Z',
            },
          },
        }),
        {
          type: 'message.created',
          occurred_at: '2026-08-03T12:00:00Z',
          data: {
            conversation_id: 'conv-1',
            contact_id: CONTACT,
            message_id: 'msg-other-tab',
            body_preview: 'Hello from the other tab',
            provider_message_id: 'SM999',
            message_status: 'created',
          },
        },
        { ...context, openThreadKey: THREAD }
      );

      const expectedPreview = {
        body: 'Hello from the other tab',
        created_at: '2026-08-03T12:00:00Z',
      };
      expect(patch.threads[THREAD]).toMatchObject(expectedPreview);
      expect(patch.unreadThreads[THREAD]).toMatchObject({
        ...expectedPreview,
        unread: true,
      });
      // Membership must stay unchanged — do not newly mark unread.
      expect(patch.unreadKeys).toBeUndefined();
    });

    it('does not clobber a newer Unread preview when All is stale', () => {
      const patch = handleMessageCreated(
        state({
          conversation: [],
          unreadKeys: [THREAD],
          threads: {
            [THREAD]: {
              to: THREAD,
              contact_id: CONTACT,
              body: 'Stale All preview',
              created_at: '2026-07-30T09:00:00Z',
            },
          },
          unreadThreads: {
            [THREAD]: {
              to: THREAD,
              contact_id: CONTACT,
              body: 'Newer Unread-only reconcile',
              created_at: '2026-08-03T13:00:00Z',
              unread: true,
            },
          },
        }),
        {
          type: 'message.created',
          occurred_at: '2026-08-03T12:00:00Z',
          data: {
            conversation_id: 'conv-1',
            contact_id: CONTACT,
            message_id: 'msg-other-tab',
            body_preview: 'Mid outbound',
          },
        },
        context
      );

      // All accepts the mid outbound (newer than stale All).
      expect(patch.threads[THREAD]).toMatchObject({
        body: 'Mid outbound',
        created_at: '2026-08-03T12:00:00Z',
      });
      // Unread keeps its newer reconcile preview and unread flag.
      expect(patch.unreadThreads[THREAD]).toMatchObject({
        body: 'Newer Unread-only reconcile',
        created_at: '2026-08-03T13:00:00Z',
        unread: true,
      });
    });

    it('does not add Unread membership for other-tab outbound on a read thread', () => {
      const patch = handleMessageCreated(
        state({
          conversation: [],
          unreadKeys: [],
          unreadThreads: {},
        }),
        {
          type: 'message.created',
          occurred_at: '2026-08-03T12:00:00Z',
          data: {
            conversation_id: 'conv-1',
            contact_id: CONTACT,
            message_id: 'msg-other-tab',
            body_preview: 'Hello from the other tab',
          },
        },
        context
      );

      expect(patch.threads[THREAD]).toMatchObject({
        body: 'Hello from the other tab',
        created_at: '2026-08-03T12:00:00Z',
      });
      expect(patch.unreadThreads).toBeUndefined();
      expect(patch.unreadKeys).toBeUndefined();
    });
  });

  describe('handleMessageSent', () => {
    const currentUser = {
      uuid: 'user-uuid-1',
      first_name: 'Testman',
      last_name: 'Jones',
      email: 'tj@test.com',
      id: 42,
    };

    it('updates sid and status on an existing open-conversation message', () => {
      const patch = handleMessageSent(
        state({
          conversation: [
            {
              message_id: 'msg-out',
              body: 'Outbound',
              status: 'message-created',
              sent_user: {
                uuid: 'user-uuid-1',
                first_name: 'Testman',
                last_name: 'Jones',
                email: 'tj@test.com',
              },
            },
          ],
        }),
        {
          type: 'message.sent',
          occurred_at: '2026-08-03T12:01:00Z',
          data: {
            conversation_id: 'conv-1',
            message_id: 'msg-out',
            provider_message_id: 'SM456',
            message_status: 'created',
          },
        },
        { ...context, openThreadKey: THREAD, currentUser }
      );

      expect(patch.conversation[0]).toMatchObject({
        message_id: 'msg-out',
        sid: 'SM456',
        provider_sid: 'SM456',
        status: 'sent',
        sent_at: '2026-08-03T12:01:00Z',
      });
      // Already attributed — no conversation refetch.
      expect(patch.refetch).toBeUndefined();
    });

    it('populates sent_user from the session user for a self-send pending marker', () => {
      const patch = handleMessageSent(
        state({
          conversation: [
            {
              message_id: 'msg-out',
              body: 'Outbound',
              status: 'created',
              pending: true,
            },
          ],
        }),
        {
          type: 'message.sent',
          occurred_at: '2026-08-03T12:01:00Z',
          data: {
            conversation_id: 'conv-1',
            message_id: 'msg-out',
            provider_message_id: 'SM456',
          },
        },
        { ...context, openThreadKey: THREAD, currentUser }
      );

      expect(patch.conversation[0]).toMatchObject({
        message_id: 'msg-out',
        status: 'sent',
        sent_user: {
          uuid: 'user-uuid-1',
          first_name: 'Testman',
          last_name: 'Jones',
          email: 'tj@test.com',
        },
      });
      expect(patch.conversation[0]).not.toHaveProperty('pending');
      // Self-send attribution is local — never a conversation/list refetch.
      expect(patch.refetch).toBeUndefined();
    });

    it('schedules a targeted conversation refetch when sent_user is unknown', () => {
      const patch = handleMessageSent(
        state({
          conversation: [
            {
              message_id: 'msg-other',
              body: 'From another tab',
              status: 'message-created',
            },
          ],
        }),
        {
          type: 'message.sent',
          occurred_at: '2026-08-03T12:01:00Z',
          data: {
            conversation_id: 'conv-1',
            message_id: 'msg-other',
            provider_message_id: 'SM789',
          },
        },
        { ...context, openThreadKey: THREAD, currentUser }
      );

      expect(patch.conversation[0]).toMatchObject({
        message_id: 'msg-other',
        status: 'sent',
      });
      expect(patch.conversation[0].sent_user).toBeUndefined();
      expect(patch.refetch).toBe('conversation');
    });

    it('emits echo evidence and schedules attribution refetch when the open-thread row is missing', () => {
      // Other-tab race: message.sent can beat message.created — still one
      // conversation-scoped GET so Sent By is not stuck blank after upsert.
      // A pending-* self-send placeholder must not trigger this refetch (that
      // would duplicate the bubble beside the placeholder).
      const withoutPlaceholder = handleMessageSent(
        state({ conversation: [] }),
        {
          type: 'message.sent',
          data: {
            conversation_id: 'conv-1',
            contact_id: CONTACT,
            message_id: 'msg-missing',
            provider_message_id: 'SM789',
          },
        },
        { ...context, openThreadKey: THREAD }
      );

      expect(withoutPlaceholder).toEqual({
        outboundEcho: { type: 'sent', messageId: 'msg-missing' },
        refetch: 'conversation',
      });

      const withPlaceholder = handleMessageSent(
        state({
          conversation: [
            {
              _id: 'pending-uuid-1',
              message_id: 'pending-uuid-1',
              body: 'Optimistic',
              pending: true,
              created_at: '2026-08-03T12:00:00Z',
            },
          ],
        }),
        {
          type: 'message.sent',
          data: {
            conversation_id: 'conv-1',
            contact_id: CONTACT,
            message_id: 'msg-real-1',
            provider_message_id: 'SM789',
            body_preview: 'Optimistic',
          },
        },
        { ...context, openThreadKey: THREAD }
      );

      expect(withPlaceholder).toEqual({
        outboundEcho: { type: 'sent', messageId: 'msg-real-1' },
      });
      expect(withPlaceholder.refetch).toBeUndefined();
    });

    it('emits echo evidence and clears pending on the re-keyed optimistic row', () => {
      const patch = handleMessageSent(
        state({
          conversation: [
            {
              message_id: 'msg-out',
              body: 'Outbound',
              status: 'created',
              pending: true,
              sent_user: {
                uuid: 'user-uuid-1',
                first_name: 'Testman',
                last_name: 'Jones',
                email: 'tj@test.com',
              },
            },
          ],
        }),
        {
          type: 'message.sent',
          occurred_at: '2026-08-03T12:01:00Z',
          data: {
            conversation_id: 'conv-1',
            message_id: 'msg-out',
            provider_message_id: 'SM456',
          },
        },
        { ...context, openThreadKey: THREAD, currentUser }
      );

      expect(patch.outboundEcho).toEqual({
        type: 'sent',
        messageId: 'msg-out',
      });
      expect(patch.conversation[0]).toMatchObject({
        message_id: 'msg-out',
        status: 'sent',
      });
      expect(patch.conversation[0]).not.toHaveProperty('pending');
      expect(patch.refetch).toBeUndefined();
    });

    it('emits echo evidence without state changes when no thread is open', () => {
      const patch = handleMessageSent(
        state({ conversation: [] }),
        {
          type: 'message.sent',
          data: { message_id: 'msg-out' },
        },
        { ...context, openThreadKey: null }
      );

      expect(patch).toEqual({
        outboundEcho: { type: 'sent', messageId: 'msg-out' },
      });
    });
  });

  describe('handleMessageStatusUpdated', () => {
    it('does not regress delivered to queued', () => {
      const patch = handleMessageStatusUpdated(
        state({
          conversation: [
            {
              message_id: 'msg-out',
              status: 'delivered',
              delivered_at: '2026-07-30T11:07:00Z',
            },
          ],
        }),
        {
          type: 'message.status_updated',
          payload: { message_id: 'msg-out', status: 'queued' },
        },
        { ...context, openThreadKey: THREAD }
      );

      expect(patch).toEqual({});
    });

    it('still applies sid and provider_sid when status update regresses', () => {
      const patch = handleMessageStatusUpdated(
        state({
          conversation: [
            {
              message_id: 'msg-out',
              status: 'delivered',
              delivered_at: '2026-07-30T11:07:00Z',
            },
          ],
        }),
        {
          type: 'message.status_updated',
          payload: {
            message_id: 'msg-out',
            status: 'queued',
            sid: 'SM123',
            provider_sid: 'PS456',
          },
        },
        { ...context, openThreadKey: THREAD }
      );

      expect(patch.conversation[0]).toMatchObject({
        status: 'delivered',
        delivered_at: '2026-07-30T11:07:00Z',
        sid: 'SM123',
        provider_sid: 'PS456',
      });
    });

    it('applies delivered from live data.message_status and sets delivered_at', () => {
      const patch = handleMessageStatusUpdated(
        state({
          conversation: [
            {
              message_id: 'msg-out',
              status: 'sent',
              delivered_at: null,
              failed_at: null,
            },
          ],
        }),
        {
          type: 'message.status_updated',
          occurred_at: '2026-08-03T12:05:00Z',
          data: {
            message_id: 'msg-out',
            message_status: 'delivered',
            delivery_datetime: '2026-08-03T12:04:30Z',
            provider_message_id: 'SM123',
          },
        },
        { ...context, openThreadKey: THREAD }
      );

      expect(patch.conversation[0]).toMatchObject({
        status: 'delivered',
        delivered_at: '2026-08-03T12:04:30Z',
        failed_at: null,
        sid: 'SM123',
        provider_sid: 'SM123',
      });
    });

    it('applies failed from live data.message_status and sets failed_at', () => {
      const patch = handleMessageStatusUpdated(
        state({
          conversation: [
            {
              message_id: 'msg-out',
              status: 'sent',
              delivered_at: null,
              failed_at: null,
            },
          ],
        }),
        {
          type: 'message.status_updated',
          occurred_at: '2026-08-03T12:05:00Z',
          data: {
            message_id: 'msg-out',
            message_status: 'failed',
            delivery_datetime: '2026-08-03T12:04:45Z',
            error_message: 'Permission to send an SMS has not been enabled',
          },
        },
        { ...context, openThreadKey: THREAD }
      );

      expect(patch.conversation[0]).toMatchObject({
        status: 'failed',
        failed_at: '2026-08-03T12:04:45Z',
        delivered_at: null,
        retryable: true,
      });
    });

    it('applies undelivered the same as failed for UI timestamps', () => {
      const patch = handleMessageStatusUpdated(
        state({
          conversation: [
            {
              message_id: 'msg-out',
              status: 'sent',
              delivered_at: null,
              failed_at: null,
            },
          ],
        }),
        {
          type: 'message.status_updated',
          data: {
            message_id: 'msg-out',
            message_status: 'undelivered',
            delivery_datetime: '2026-08-03T12:06:00Z',
          },
        },
        { ...context, openThreadKey: THREAD }
      );

      expect(patch.conversation[0]).toMatchObject({
        status: 'undelivered',
        failed_at: '2026-08-03T12:06:00Z',
        delivered_at: null,
        retryable: true,
      });
    });
  });

  describe('mapInboxEvent', () => {
    it('routes message.received to the received handler', () => {
      const patch = mapInboxEvent(
        state(),
        {
          type: 'message.received',
          payload: {
            conversation_id: 'conv-1',
            contact_id: CONTACT,
            body: 'Routed',
            to: THREAD,
            created_at: '2026-07-30T12:00:00Z',
          },
        },
        context
      );

      expect(patch.threads[THREAD].body).toBe('Routed');
    });

    it('emits update latency with latency_ms after a successful patch', () => {
      const telemetry = { updateLatency: jest.fn() };
      const startMs = Date.parse('2026-07-30T12:00:00.000Z');
      const endMs = startMs + 42;
      const event = {
        type: 'message.received',
        event_id: 'evt-latency-1',
        account_id: ACCOUNT_ID,
        timestamp: '2026-07-30T12:00:00.000Z',
        payload: {
          conversation_id: 'conv-1',
          contact_id: CONTACT,
          body: 'Latency',
          to: THREAD,
          created_at: '2026-07-30T12:00:00Z',
        },
      };

      const patch = mapInboxEvent(state(), event, {
        ...context,
        telemetry,
        now: () => endMs,
      });

      expect(isSuccessfulInboxPatch(patch)).toBe(true);
      expect(telemetry.updateLatency).toHaveBeenCalledTimes(1);
      expect(telemetry.updateLatency).toHaveBeenCalledWith({
        account_id: ACCOUNT_ID,
        event_type: 'message.received',
        event_id: 'evt-latency-1',
        latency_ms: 42,
      });
    });

    it('uses router receive stamp when timestamp / occurred_at are absent', () => {
      const telemetry = { updateLatency: jest.fn() };
      const receivedAt = 1_700_000_000_000;
      const endMs = receivedAt + 15;
      const event = {
        type: 'message.received',
        event_id: 'evt-latency-stamp',
        account_id: ACCOUNT_ID,
        payload: {
          conversation_id: 'conv-1',
          contact_id: CONTACT,
          body: 'Stamped',
          to: THREAD,
          created_at: '2026-07-30T12:00:00Z',
        },
      };
      stampFanoutReceivedAt(event, receivedAt);

      mapInboxEvent(state(), event, {
        ...context,
        telemetry,
        now: () => endMs,
      });

      expect(telemetry.updateLatency).toHaveBeenCalledWith(
        expect.objectContaining({ latency_ms: 15 })
      );
    });

    it('does not emit update latency for empty / unknown-type patches', () => {
      const telemetry = { updateLatency: jest.fn() };

      expect(
        mapInboxEvent(
          state(),
          { type: 'totally.unknown', event_id: 'evt-x', account_id: ACCOUNT_ID },
          { ...context, telemetry, now: () => 100 }
        )
      ).toEqual({});

      expect(
        mapInboxEvent(
          state(),
          {
            type: 'message.status_updated',
            event_id: 'evt-no-op',
            account_id: ACCOUNT_ID,
            payload: { message_id: null },
          },
          {
            ...context,
            openThreadKey: THREAD,
            telemetry,
            now: () => 100,
          }
        )
      ).toEqual({});

      expect(telemetry.updateLatency).not.toHaveBeenCalled();
    });
  });

  describe('resolveFanoutStartMs', () => {
    it('prefers timestamp, then occurred_at, then receive stamp', () => {
      const withBoth = {
        timestamp: '2026-07-30T12:00:00.000Z',
        occurred_at: '2026-07-30T11:00:00.000Z',
      };
      stampFanoutReceivedAt(withBoth, 1);
      expect(resolveFanoutStartMs(withBoth)).toBe(
        Date.parse('2026-07-30T12:00:00.000Z')
      );

      const withOccurred = { occurred_at: '2026-07-30T11:00:00.000Z' };
      stampFanoutReceivedAt(withOccurred, 1);
      expect(resolveFanoutStartMs(withOccurred)).toBe(
        Date.parse('2026-07-30T11:00:00.000Z')
      );

      const stampedOnly = {};
      stampFanoutReceivedAt(stampedOnly, 99);
      expect(resolveFanoutStartMs(stampedOnly, () => 0)).toBe(99);
      expect(resolveFanoutStartMs({}, () => 123)).toBe(123);
    });
  });
});
