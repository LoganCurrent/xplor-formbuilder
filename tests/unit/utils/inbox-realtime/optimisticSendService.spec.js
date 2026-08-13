import { OptimisticSendService } from '@/utils/inbox-realtime/optimisticSendService';

const THREAD = '+15551110001';
const CONTACT = 101;

function createHarness(overrides = {}) {
  const state = {
    openThreadKey: THREAD,
    conversation: [
      {
        _id: 'msg-older',
        message_id: 'msg-older',
        body: 'Earlier',
        created_at: '2026-07-31T10:00:00Z',
        from: THREAD,
      },
    ],
    threads: {
      [THREAD]: {
        to: THREAD,
        contact_id: CONTACT,
        body: 'Earlier',
        created_at: '2026-07-31T10:00:00Z',
      },
    },
    unreadThreads: {},
    composerBody: 'Hello optimistic',
    drafts: {},
    user: {
      id: 42,
      first_name: 'T',
      last_name: 'J',
      email: 't@t.co',
      uuid: 'u-1',
    },
  };

  let uuidCounter = 0;
  const timers = [];
  const deps = {
    sendContactMessage: jest.fn(),
    getOpenThreadKey: () => state.openThreadKey,
    getConversation: () => state.conversation,
    setConversation: (c) => (state.conversation = c),
    getThreads: () => state.threads,
    setThreads: (t) => (state.threads = t),
    getUnreadThreads: () => state.unreadThreads,
    setUnreadThreads: (u) => (state.unreadThreads = u),
    getComposerBody: () => state.composerBody,
    setComposerBody: (b) => (state.composerBody = b),
    getDraft: (contactId) => state.drafts[contactId],
    setDraft: (contactId, body) => (state.drafts[contactId] = body),
    clearDraft: (contactId) => delete state.drafts[contactId],
    getCurrentUser: () => state.user,
    getThread: (threadKey) =>
      state.threads?.[threadKey] ?? state.unreadThreads?.[threadKey] ?? null,
    fetchConversationPage: jest.fn(),
    onLegacySuccess: jest.fn(),
    notify: jest.fn(),
    scrollToBottom: jest.fn(),
    now: () => '2026-08-03T12:00:00.000Z',
    randomId: () => `uuid-${++uuidCounter}`,
    setTimer: (fn, ms) => {
      const timer = { fn, ms, cleared: false };
      timers.push(timer);
      return timer;
    },
    clearTimer: (timer) => {
      if (timer) timer.cleared = true;
    },
    ...overrides,
  };

  return { service: new OptimisticSendService(deps), deps, state, timers };
}

function sendInput(overrides = {}) {
  return {
    payload: { contact_id: CONTACT, body: 'Hello optimistic' },
    bodyText: 'Hello optimistic',
    contactId: CONTACT,
    threadKey: THREAD,
    ...overrides,
  };
}

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((res, rej) => ([resolve, reject] = [res, rej]));
  return { promise, resolve, reject };
}

const mockSuccess = (deps) =>
  deps.sendContactMessage.mockResolvedValue({
    message_id: 'msg-real-1',
    message: 'Queued',
  });

const serverMsg = (overrides = {}) => ({
  message_id: 'msg-real-1',
  body: 'Hello optimistic',
  created_at: '2026-08-03T12:00:00.000Z',
  ...overrides,
});

const expectToast = (deps, type) =>
  expect(deps.notify).toHaveBeenCalledWith(expect.objectContaining({ type }));
const expectNoToast = (deps, type) =>
  expect(deps.notify).not.toHaveBeenCalledWith(
    expect.objectContaining({ type })
  );

const pendingRow = (state) =>
  state.conversation.find((m) => m.pending === true);
const byMessageId = (state, id) =>
  state.conversation.find((m) => m.message_id === id);
const echoFor = (overrides = {}) => ({
  type: 'created',
  threadKey: THREAD,
  messageId: 'msg-real-1',
  body: 'Hello optimistic',
  createdAt: '2026-08-03T12:00:00.500Z',
  ...overrides,
});

describe('optimisticSendService', () => {
  describe('send (placeholder insert)', () => {
    it('inserts a pending outbound row, clears composer/draft, updates previews', async () => {
      const post = deferred();
      const { service, deps, state } = createHarness();
      state.drafts[CONTACT] = 'Hello optimistic';
      state.unreadThreads = {
        [THREAD]: { to: THREAD, contact_id: CONTACT, body: 'Earlier' },
      };
      deps.sendContactMessage.mockReturnValue(post.promise);

      const sendPromise = service.send(sendInput());

      expect(state.conversation).toHaveLength(2);
      expect(pendingRow(state)).toMatchObject({
        _id: 'pending-uuid-1',
        message_id: 'pending-uuid-1',
        body: 'Hello optimistic',
        created_at: '2026-08-03T12:00:00.000Z',
        pending: true,
        sent_user: {
          first_name: 'T',
          last_name: 'J',
          email: 't@t.co',
          uuid: 'u-1',
        },
      });
      // Outbound rows must not carry `from`; composer/draft cleared at once.
      expect(pendingRow(state)).not.toHaveProperty('from');
      expect(state.composerBody).toBe('');
      expect(state.drafts[CONTACT]).toBeUndefined();
      expect(deps.scrollToBottom).toHaveBeenCalledWith(THREAD);
      // Both list previews move to the optimistic write locally.
      const preview = {
        body: 'Hello optimistic',
        created_at: '2026-08-03T12:00:00.000Z',
      };
      expect(state.threads[THREAD]).toMatchObject(preview);
      expect(state.unreadThreads[THREAD]).toMatchObject(preview);

      post.resolve({ message: 'Queued' });
      await sendPromise;
    });
  });
  describe('success toast suppression (realtime path)', () => {
    it('does not fire a success toast when POST accepts with message_id', async () => {
      const { service, deps } = createHarness();
      mockSuccess(deps);

      await service.send(sendInput());

      expectNoToast(deps, 'success');
      expect(deps.notify).not.toHaveBeenCalled();
    });

    it('does not fire a success toast on the no-message_id legacy fallback', async () => {
      const { service, deps } = createHarness();
      deps.sendContactMessage.mockResolvedValue({ message: 'Queued' });

      await service.send(sendInput());

      expectNoToast(deps, 'success');
      expect(deps.notify).not.toHaveBeenCalled();
    });

    it('still fires an error toast when POST rejects', async () => {
      const { service, deps } = createHarness();
      deps.sendContactMessage.mockRejectedValue(new Error('boom'));

      await service.send(sendInput());

      expectToast(deps, 'error');
      expectNoToast(deps, 'success');
    });
  });

  describe('POST success with message_id', () => {
    it('re-keys the placeholder, keeps it pending, and schedules safety', async () => {
      const { service, deps, state, timers } = createHarness();
      mockSuccess(deps);

      await service.send(sendInput());

      expect(byMessageId(state, 'msg-real-1')).toMatchObject({
        _id: 'msg-real-1',
        status: 'created',
        pending: true,
        body: 'Hello optimistic',
      });
      expect(byMessageId(state, 'pending-uuid-1')).toBeUndefined();
      // Optimistic bubble is the feedback — no success toast on realtime path.
      expectNoToast(deps, 'success');
      // Missed-event safety scheduled; never the legacy refetch path.
      expect(timers).toHaveLength(1);
      expect(timers[0].ms).toBe(30000);
      expect(deps.onLegacySuccess).not.toHaveBeenCalled();
    });
    it('settles without a safety fetch once the echo arrives by messageId', async () => {
      const { service, deps, state, timers } = createHarness();
      mockSuccess(deps);

      await service.send(sendInput());
      service.handleOutboundEcho({ type: 'sent', messageId: 'msg-real-1' });

      expect(timers[0].cleared).toBe(true);
      expect(deps.fetchConversationPage).not.toHaveBeenCalled();
      expect(byMessageId(state, 'msg-real-1')).toBeDefined();
    });
    it('merges into an event copy that won the race instead of duplicating', async () => {
      const post = deferred();
      const { service, deps, state } = createHarness();
      deps.sendContactMessage.mockReturnValue(post.promise);

      const sendPromise = service.send(sendInput());
      // Simulate the mapper inserting the real row (echo) before re-key.
      state.conversation = [
        ...state.conversation,
        serverMsg({
          _id: 'msg-real-1',
          created_at: '2026-08-03T12:00:01.000Z',
          status: 'message-created',
        }),
      ];
      post.resolve({ message_id: 'msg-real-1', message: 'Queued' });
      await sendPromise;

      const realRows = state.conversation.filter(
        (m) => m.message_id === 'msg-real-1'
      );
      expect(realRows).toHaveLength(1);
      expect(realRows[0]).not.toHaveProperty('pending');
      expect(byMessageId(state, 'pending-uuid-1')).toBeUndefined();
    });
    it('seeds the real id and reconciles immediately when the placeholder was wiped', async () => {
      const post = deferred();
      const { service, deps, state, timers } = createHarness();
      deps.sendContactMessage.mockReturnValue(post.promise);
      deps.fetchConversationPage.mockResolvedValue({ conversation: [] });

      const sendPromise = service.send(sendInput());
      state.conversation = []; // Conversation round-trip wiped the row.
      post.resolve({ message_id: 'msg-real-1', message: 'Queued' });
      await sendPromise;

      expect(byMessageId(state, 'msg-real-1')).toBeDefined();
      expect(deps.fetchConversationPage).toHaveBeenCalledTimes(1);
      expect(timers).toHaveLength(0);
    });
    it('does not mutate the open conversation after the user switches threads', async () => {
      const post = deferred();
      const { service, deps, state } = createHarness();
      deps.sendContactMessage.mockReturnValue(post.promise);

      const sendPromise = service.send(sendInput());
      state.openThreadKey = '+15559990000';
      post.resolve({ message_id: 'msg-real-1', message: 'Queued' });
      await sendPromise;

      expect(pendingRow(state)).toBeDefined();
      expect(deps.fetchConversationPage).not.toHaveBeenCalled();
    });
  });
  describe('POST success without message_id (legacy fallback)', () => {
    it('runs the legacy success handler and never fails the send on refetch errors', async () => {
      const { service, deps } = createHarness();
      deps.sendContactMessage.mockResolvedValue({ message: 'Queued' });
      deps.onLegacySuccess.mockRejectedValue(new Error('refetch failed'));

      await expect(service.send(sendInput())).resolves.toBeUndefined();

      expect(deps.onLegacySuccess).toHaveBeenCalledTimes(1);
      // Still on the realtime path (service only runs when flag is on).
      expectNoToast(deps, 'success');
    });
    it('clears the optimistic pending flag so a failed refetch never lingers in-flight', async () => {
      const { service, deps, state } = createHarness();
      deps.sendContactMessage.mockResolvedValue({ message: 'Queued' });
      deps.onLegacySuccess.mockRejectedValue(new Error('refetch failed'));

      await service.send(sendInput());

      // The server accepted the message: the optimistic row stays, but no
      // longer shows as an in-flight send even though the refetch failed.
      const row = byMessageId(state, 'pending-uuid-1');
      expect(row).toBeDefined();
      expect(row).not.toHaveProperty('pending');
    });
  });
  describe('POST failure', () => {
    it('removes the placeholder, restores composer/draft, rolls back previews, toasts', async () => {
      const { service, deps, state } = createHarness();
      state.unreadThreads = {
        [THREAD]: {
          to: THREAD,
          contact_id: CONTACT,
          body: 'Earlier unread',
          created_at: '2026-07-31T09:00:00Z',
        },
      };
      deps.sendContactMessage.mockRejectedValue(new Error('boom'));

      await service.send(sendInput());

      expect(state.conversation).toHaveLength(1);
      expect(pendingRow(state)).toBeUndefined();
      expect(state.composerBody).toBe('Hello optimistic');
      expect(state.drafts[CONTACT]).toBe('Hello optimistic');
      expect(state.threads[THREAD]).toMatchObject({
        body: 'Earlier',
        created_at: '2026-07-31T10:00:00Z',
      });
      expect(state.unreadThreads[THREAD]).toMatchObject({
        body: 'Earlier unread',
        created_at: '2026-07-31T09:00:00Z',
      });
      expectToast(deps, 'error');

      // Previews that already moved on are left alone.
      const post = deferred();
      deps.sendContactMessage.mockReturnValue(post.promise);
      const sendPromise = service.send(sendInput());
      state.threads = {
        ...state.threads,
        [THREAD]: {
          ...state.threads[THREAD],
          body: 'a later send',
          created_at: '2026-08-03T12:00:05.000Z',
        },
      };
      post.reject(new Error('boom'));
      await sendPromise;

      expect(state.threads[THREAD].body).toBe('a later send');
    });
    it('never clobbers newer composer typing or drafts saved mid-flight', async () => {
      const post = deferred();
      const { service, deps, state } = createHarness();
      deps.sendContactMessage.mockReturnValue(post.promise);

      const sendPromise = service.send(sendInput());
      state.composerBody = 'newer typing';
      state.drafts[CONTACT] = 'newer saved draft';
      post.reject(new Error('boom'));
      await sendPromise;

      expect(state.composerBody).toBe('newer typing');
      expect(state.drafts[CONTACT]).toBe('newer saved draft');
    });
    it('restores the draft for the send target when the user switched threads', async () => {
      const post = deferred();
      const { service, deps, state } = createHarness();
      deps.sendContactMessage.mockReturnValue(post.promise);

      const sendPromise = service.send(sendInput());
      state.openThreadKey = '+15559990000';
      state.composerBody = 'other thread draft';
      post.reject(new Error('boom'));
      await sendPromise;

      // Composer of the newly open thread is untouched; the failed text goes
      // back to the originating contact's draft; placeholder left alone.
      expect(state.composerBody).toBe('other thread draft');
      expect(state.drafts[CONTACT]).toBe('Hello optimistic');
      expect(pendingRow(state)).toBeDefined();
    });
    it('is a silent success when an echo already proved acceptance', async () => {
      const post = deferred();
      const { service, deps, state } = createHarness();
      deps.sendContactMessage.mockReturnValue(post.promise);

      const sendPromise = service.send(sendInput());
      service.handleOutboundEcho(
        echoFor({ adoptedPendingId: 'pending-uuid-1' })
      );
      post.reject(new Error('network')); // HTTP response lost after accept.
      await sendPromise;

      expectNoToast(deps, 'error');
      expect(state.composerBody).toBe('');
      expect(state.drafts[CONTACT]).toBeUndefined();
      // The stale placeholder copy is dropped; the adopted row stays.
      expect(byMessageId(state, 'pending-uuid-1')).toBeUndefined();
    });
  });
  describe('concurrent sends on one thread', () => {
    function concurrentHarness() {
      let tick = 0;
      const harness = createHarness({
        now: () =>
          new Date(
            Date.parse('2026-08-03T12:00:00.000Z') + tick++ * 1000
          ).toISOString(),
      });
      const first = deferred();
      const second = deferred();
      harness.deps.sendContactMessage
        .mockReturnValueOnce(first.promise)
        .mockReturnValueOnce(second.promise);
      const firstSend = harness.service.send(
        sendInput({
          payload: { contact_id: CONTACT, body: 'First' },
          bodyText: 'First',
        })
      );
      harness.state.composerBody = 'Second';
      const secondSend = harness.service.send(
        sendInput({
          payload: { contact_id: CONTACT, body: 'Second' },
          bodyText: 'Second',
        })
      );
      return { ...harness, first, second, firstSend, secondSend };
    }

    it('accumulates concurrent failure restores in send order and rolls back to the true prior preview', async () => {
      const { deps, state, first, second, firstSend, secondSend } =
        concurrentHarness();

      first.reject(new Error('boom'));
      await firstSend;

      // The earlier failure restores its own body; the later send's preview write stays.
      expect(state.composerBody).toBe('First');
      expect(state.drafts[CONTACT]).toBe('First');
      expect(state.threads[THREAD].body).toBe('Second');

      second.reject(new Error('boom'));
      await secondSend;

      // The later body is not dropped: both accumulate in send order...
      expect(state.composerBody).toBe('First\nSecond');
      expect(state.drafts[CONTACT]).toBe('First\nSecond');
      // ...and the preview rolls back to the true prior, not the failed earlier write.
      expect(state.threads[THREAD]).toMatchObject({
        body: 'Earlier',
        created_at: '2026-07-31T10:00:00Z',
      });
      expect(
        deps.notify.mock.calls.filter(([t]) => t.type === 'error')
      ).toHaveLength(2);
    });

    it('keeps send order even when the later send fails first', async () => {
      const { state, first, second, firstSend, secondSend } =
        concurrentHarness();

      second.reject(new Error('boom'));
      await secondSend;
      // The still-in-flight earlier send's preview write is restored.
      expect(state.threads[THREAD].body).toBe('First');
      expect(state.composerBody).toBe('Second');

      first.reject(new Error('boom'));
      await firstSend;
      expect(state.composerBody).toBe('First\nSecond');
      expect(state.threads[THREAD].body).toBe('Earlier');
    });

    it('never clobbers user typing that landed after a failure restore', async () => {
      const { state, first, second, firstSend, secondSend } =
        concurrentHarness();

      first.reject(new Error('boom'));
      await firstSend;
      state.composerBody = 'user takeover';
      state.drafts[CONTACT] = 'user takeover';

      second.reject(new Error('boom'));
      await secondSend;
      expect(state.composerBody).toBe('user takeover');
      expect(state.drafts[CONTACT]).toBe('user takeover');
    });
  });
  describe('echo correlation', () => {
    it('settles the POST-success path immediately when the echo adopted first', async () => {
      const post = deferred();
      const { service, deps, state, timers } = createHarness();
      deps.sendContactMessage.mockReturnValue(post.promise);

      const sendPromise = service.send(sendInput());
      // Simulate the mapper adopting the placeholder: it re-keys the row to
      // the real id before the echo reaches the service.
      state.conversation = state.conversation.map((m) =>
        m.message_id === 'pending-uuid-1'
          ? { ...m, _id: 'msg-real-1', message_id: 'msg-real-1' }
          : m
      );
      service.handleOutboundEcho(
        echoFor({ adoptedPendingId: 'pending-uuid-1' })
      );
      post.resolve({ message_id: 'msg-real-1', message: 'Queued' });
      await sendPromise;

      expect(timers).toHaveLength(0);
      expect(deps.fetchConversationPage).not.toHaveBeenCalled();
      // The adopted row is already rendered: no re-key, nothing to do.
      expect(byMessageId(state, 'msg-real-1')).toBeDefined();
      expect(state.conversation).toHaveLength(2);

      // Malformed echoes are ignored.
      expect(() => {
        service.handleOutboundEcho(null);
        service.handleOutboundEcho('nope');
        service.handleOutboundEcho({});
      }).not.toThrow();
    });
    it("clears the adopted row's pending flag when an early echo beats the POST", async () => {
      const post = deferred();
      const { service, deps, state, timers } = createHarness();
      deps.sendContactMessage.mockReturnValue(post.promise);

      const sendPromise = service.send(sendInput());
      // Mapper adoption re-keys the row to the real id; its merge preserves
      // `pending`, so the POST-settle path must clear it or the accepted
      // send shows in-flight forever.
      state.conversation = state.conversation.map((m) =>
        m.message_id === 'pending-uuid-1'
          ? { ...m, _id: 'msg-real-1', message_id: 'msg-real-1' }
          : m
      );
      service.handleOutboundEcho(
        echoFor({ adoptedPendingId: 'pending-uuid-1' })
      );
      post.resolve({ message_id: 'msg-real-1', message: 'Queued' });
      await sendPromise;

      expect(timers).toHaveLength(0);
      const row = byMessageId(state, 'msg-real-1');
      expect(row).toBeDefined();
      expect(row).not.toHaveProperty('pending');
      expect(byMessageId(state, 'pending-uuid-1')).toBeUndefined();
    });
    it("clears the adopted row's pending flag when the POST rejects after adoption", async () => {
      const post = deferred();
      const { service, deps, state } = createHarness();
      deps.sendContactMessage.mockReturnValue(post.promise);

      const sendPromise = service.send(sendInput());
      state.conversation = state.conversation.map((m) =>
        m.message_id === 'pending-uuid-1'
          ? { ...m, _id: 'msg-real-1', message_id: 'msg-real-1' }
          : m
      );
      service.handleOutboundEcho(
        echoFor({ adoptedPendingId: 'pending-uuid-1' })
      );
      post.reject(new Error('network')); // HTTP response lost after accept.
      await sendPromise;

      expectNoToast(deps, 'error');
      const row = byMessageId(state, 'msg-real-1');
      expect(row).toBeDefined();
      expect(row).not.toHaveProperty('pending');
      expect(byMessageId(state, 'pending-uuid-1')).toBeUndefined();
    });
    it('attributes an off-thread echo FIFO and never claims one echo twice', async () => {
      const first = deferred();
      const second = deferred();
      const { service, deps, state } = createHarness();
      deps.sendContactMessage
        .mockReturnValueOnce(first.promise)
        .mockReturnValueOnce(second.promise);

      // Two concurrent same-body sends to the same thread.
      const sameBody = {
        payload: { contact_id: CONTACT, body: 'Same body' },
        bodyText: 'Same body',
      };
      const firstSend = service.send(sendInput(sameBody));
      state.composerBody = 'Same body';
      const secondSend = service.send(sendInput(sameBody));

      // User switched away: the echo cannot adopt either placeholder and
      // falls back to registry attribution — the oldest awaiting send wins.
      state.openThreadKey = '+15559990000';
      service.handleOutboundEcho(echoFor({ body: 'Same body' }));

      // The echo's send: a lost HTTP response is a silent success...
      first.reject(new Error('network'));
      await firstSend;
      expectNoToast(deps, 'error');

      // ...while the un-echoed send's genuine failure still surfaces.
      second.reject(new Error('boom'));
      await secondSend;
      expect(
        deps.notify.mock.calls.filter(([t]) => t.type === 'error')
      ).toHaveLength(1);
    });
    it('never re-attributes a stale adoption to another same-body send', async () => {
      const post = deferred();
      const { service, deps, state } = createHarness();
      deps.sendContactMessage.mockReturnValue(post.promise);

      const sendPromise = service.send(sendInput());
      // The echo claims adoption of a placeholder whose send is already
      // gone from the registry; this still-awaiting send merely shares
      // the body and must not claim it.
      service.handleOutboundEcho(
        echoFor({ adoptedPendingId: 'pending-settled-long-ago' })
      );
      post.reject(new Error('boom'));
      await sendPromise;

      // The stale adoption must not turn this send's genuine failure into
      // a silent success.
      expectToast(deps, 'error');
      expect(state.composerBody).toBe('Hello optimistic');
      expect(state.drafts[CONTACT]).toBe('Hello optimistic');
    });
    it('drops the leftover placeholder when a FIFO echo wins before the POST resolves', async () => {
      const post = deferred();
      const { service, deps, state } = createHarness();
      deps.sendContactMessage.mockReturnValue(post.promise);

      const sendPromise = service.send(sendInput());
      // FIFO correlation: the mapper appended the real row without
      // adopting the placeholder, so the pending copy is still present.
      state.conversation = [
        ...state.conversation,
        serverMsg({
          _id: 'msg-real-1',
          created_at: '2026-08-03T12:00:01.000Z',
        }),
      ];
      service.handleOutboundEcho(echoFor());
      post.resolve({ message_id: 'msg-real-1', message: 'Queued' });
      await sendPromise;

      expect(byMessageId(state, 'pending-uuid-1')).toBeUndefined();
      expect(
        state.conversation.filter((m) => m.message_id === 'msg-real-1')
      ).toHaveLength(1);
      expectNoToast(deps, 'success');
    });
    it('clears the pending flag when the echo settles a confirmed send', async () => {
      const { service, deps, state } = createHarness();
      mockSuccess(deps);

      await service.send(sendInput());
      // The re-keyed row intentionally stays pending after POST success.
      expect(byMessageId(state, 'msg-real-1')).toHaveProperty('pending', true);

      // The mapper's merge preserves `pending`; settling on the echo clears it.
      service.handleOutboundEcho(echoFor());
      expect(byMessageId(state, 'msg-real-1')).not.toHaveProperty('pending');
    });
    it('ignores sparse echoes instead of FIFO-claiming an awaiting send', async () => {
      const post = deferred();
      const { service, deps, state } = createHarness();
      deps.sendContactMessage.mockReturnValue(post.promise);

      const sendPromise = service.send(sendInput());
      // A created echo with no body/timestamp must not claim the send.
      service.handleOutboundEcho({
        type: 'created',
        threadKey: THREAD,
        messageId: 'msg-sparse',
      });
      // Nor one whose timestamp cannot be parsed.
      service.handleOutboundEcho(
        echoFor({ createdAt: 'not-a-date', messageId: 'msg-sparse' })
      );
      post.reject(new Error('boom'));
      await sendPromise;

      expectToast(deps, 'error');
      expect(state.composerBody).toBe('Hello optimistic');
    });
  });
  describe('missed-event safety', () => {
    it('reconciles the open conversation with one targeted fetch when no echo arrives', async () => {
      const { service, deps, state, timers } = createHarness();
      mockSuccess(deps);
      deps.fetchConversationPage.mockResolvedValue({
        conversation: [serverMsg({ status: 'sent', sid: 'SM123' })],
      });

      await service.send(sendInput());
      await timers[0].fn();

      expect(deps.fetchConversationPage).toHaveBeenCalledTimes(1);
      expect(byMessageId(state, 'msg-real-1')).toMatchObject({
        status: 'sent',
        sid: 'SM123',
      });
      expect(byMessageId(state, 'msg-real-1')).not.toHaveProperty('pending');

      // Settles early without fetching when the row already lost pending.
      const second = createHarness();
      mockSuccess(second.deps);
      await second.service.send(sendInput());
      delete byMessageId(second.state, 'msg-real-1').pending;
      await second.timers[0].fn();

      expect(second.deps.fetchConversationPage).not.toHaveBeenCalled();
    });
    it('clears the pending flag locally when the safety fetch fails', async () => {
      const { service, deps, state, timers } = createHarness();
      mockSuccess(deps);
      deps.fetchConversationPage.mockRejectedValue(new Error('offline'));

      await service.send(sendInput());
      await timers[0].fn();

      expect(byMessageId(state, 'msg-real-1')).not.toHaveProperty('pending');

      // dispose clears outstanding safety timers.
      const second = createHarness();
      mockSuccess(second.deps);
      await second.service.send(sendInput());
      second.service.dispose();

      expect(second.timers[0].cleared).toBe(true);
    });
    it('is thread-affine before and after the safety fetch', async () => {
      // Switching before the timer fires: no fetch, pending left alone.
      const first = createHarness();
      mockSuccess(first.deps);
      await first.service.send(sendInput());
      first.state.openThreadKey = '+15559990000';
      await first.timers[0].fn();

      expect(first.deps.fetchConversationPage).not.toHaveBeenCalled();
      expect(byMessageId(first.state, 'msg-real-1').pending).toBe(true);

      // Switching mid-fetch: the server page must not merge into a
      // different open thread.
      const fetchPage = deferred();
      const second = createHarness();
      mockSuccess(second.deps);
      second.deps.fetchConversationPage.mockReturnValue(fetchPage.promise);
      await second.service.send(sendInput());
      const safetyRun = second.timers[0].fn();
      second.state.openThreadKey = '+15559990000';
      fetchPage.resolve({
        conversation: [{ message_id: 'msg-real-1', body: 'Server copy' }],
      });
      await safetyRun;

      expect(byMessageId(second.state, 'msg-real-1')).toMatchObject({
        body: 'Hello optimistic',
        pending: true,
      });
    });
    it('settles the registry entry when the safety fires off-thread', async () => {
      const { service, deps, state, timers } = createHarness();
      mockSuccess(deps);

      await service.send(sendInput());
      state.openThreadKey = '+15559990000';
      await timers[0].fn();

      // Nothing local to reconcile off-thread, but the lifecycle must still
      // finish — like handlePostSuccess settling off-thread sends.
      expect(deps.fetchConversationPage).not.toHaveBeenCalled();
      expect(service.registry.size).toBe(0);
    });
    it('settles the registry entry when the thread switches mid-fetch', async () => {
      const fetchPage = deferred();
      const { service, deps, state, timers } = createHarness();
      mockSuccess(deps);
      deps.fetchConversationPage.mockReturnValue(fetchPage.promise);

      await service.send(sendInput());
      const safetyRun = timers[0].fn();
      state.openThreadKey = '+15559990000';
      fetchPage.resolve({ conversation: [serverMsg()] });
      await safetyRun;

      expect(service.registry.size).toBe(0);
    });
    it('ignores the stale safety page when a late echo settled the send mid-fetch', async () => {
      const fetchPage = deferred();
      const { service, deps, state, timers } = createHarness();
      mockSuccess(deps);
      deps.fetchConversationPage.mockReturnValue(fetchPage.promise);

      await service.send(sendInput());
      const safetyRun = timers[0].fn();
      // The echo lands while the page fetch is in flight and settles the
      // confirmed send; the page that resolves afterwards is stale.
      service.handleOutboundEcho({ type: 'sent', messageId: 'msg-real-1' });
      fetchPage.resolve({
        conversation: [serverMsg({ body: 'Stale server copy' })],
      });
      await safetyRun;

      const row = byMessageId(state, 'msg-real-1');
      expect(row).toMatchObject({ body: 'Hello optimistic' });
      expect(row).not.toHaveProperty('pending');
      expect(service.registry.size).toBe(0);
    });
    it('marks sibling in-flight sends echoed when the safety page proves acceptance', async () => {
      const first = deferred();
      const second = deferred();
      const { service, deps, state, timers } = createHarness();
      deps.sendContactMessage
        .mockReturnValueOnce(first.promise)
        .mockReturnValueOnce(second.promise);

      const sendA = service.send(
        sendInput({
          payload: { contact_id: CONTACT, body: 'First' },
          bodyText: 'First',
        })
      );
      state.composerBody = 'Second';
      const sendB = service.send(
        sendInput({
          payload: { contact_id: CONTACT, body: 'Second' },
          bodyText: 'Second',
        })
      );

      // A's POST resolves and arms the safety; B's response is still lost.
      first.resolve({ message_id: 'msg-real-A', message: 'Queued' });
      await sendA;
      expect(timers).toHaveLength(1);

      // The safety page holds both messages: the server accepted B too.
      deps.fetchConversationPage.mockResolvedValue({
        conversation: [
          serverMsg({ message_id: 'msg-real-A', body: 'First' }),
          serverMsg({
            message_id: 'msg-real-B',
            _id: 'msg-real-B',
            body: 'Second',
            created_at: '2026-08-03T12:00:01.000Z',
          }),
        ],
      });
      await timers[0].fn();

      // The page proved B's acceptance: a lost response is a silent
      // success — never failure recovery that nudges a duplicate send.
      second.reject(new Error('network'));
      await sendB;

      expectNoToast(deps, 'error');
      expect(state.composerBody).toBe('');
      expect(state.drafts[CONTACT]).toBeUndefined();
      expect(byMessageId(state, 'pending-uuid-2')).toBeUndefined();
      expect(byMessageId(state, 'msg-real-B')).toBeDefined();
    });
    it('drops the sibling placeholder as soon as the page proves acceptance', async () => {
      const first = deferred();
      const second = deferred();
      const { service, deps, state, timers } = createHarness();
      deps.sendContactMessage
        .mockReturnValueOnce(first.promise)
        .mockReturnValueOnce(second.promise);

      const sendA = service.send(
        sendInput({
          payload: { contact_id: CONTACT, body: 'First' },
          bodyText: 'First',
        })
      );
      state.composerBody = 'Second';
      const sendB = service.send(
        sendInput({
          payload: { contact_id: CONTACT, body: 'Second' },
          bodyText: 'Second',
        })
      );

      first.resolve({ message_id: 'msg-real-A', message: 'Queued' });
      await sendA;

      deps.fetchConversationPage.mockResolvedValue({
        conversation: [
          serverMsg({ message_id: 'msg-real-A', body: 'First' }),
          serverMsg({
            message_id: 'msg-real-B',
            _id: 'msg-real-B',
            body: 'Second',
            created_at: '2026-08-03T12:00:01.000Z',
          }),
        ],
      });
      await timers[0].fn();

      // Before B's HTTP call settles, the thread must not show two bubbles:
      // the server row replaced the pending placeholder.
      expect(byMessageId(state, 'pending-uuid-2')).toBeUndefined();
      expect(byMessageId(state, 'msg-real-B')).toBeDefined();
      expect(
        state.conversation.filter((m) => m.body === 'Second')
      ).toHaveLength(1);

      second.resolve({ message_id: 'msg-real-B', message: 'Queued' });
      await sendB;
      expect(
        state.conversation.filter((m) => m.body === 'Second')
      ).toHaveLength(1);
    });
    it('merges the server row at the right index after dropping a sibling placeholder', async () => {
      const first = deferred();
      const second = deferred();
      const { service, deps, state, timers } = createHarness();
      deps.sendContactMessage
        .mockReturnValueOnce(first.promise)
        .mockReturnValueOnce(second.promise);

      const sendA = service.send(
        sendInput({
          payload: { contact_id: CONTACT, body: 'First' },
          bodyText: 'First',
        })
      );
      state.composerBody = 'Second';
      const sendB = service.send(
        sendInput({
          payload: { contact_id: CONTACT, body: 'Second' },
          bodyText: 'Second',
        })
      );

      // B's live echo lands before its POST settles: the mapper appended
      // the real row (no adoption), so B's placeholder stays and B learns
      // its real id while still awaiting-post.
      state.conversation = [
        ...state.conversation,
        serverMsg({
          message_id: 'msg-real-B',
          _id: 'msg-real-B',
          body: 'Second',
          created_at: '2026-08-03T12:00:00.500Z',
          status: 'message-created',
        }),
      ];
      service.handleOutboundEcho(
        echoFor({ messageId: 'msg-real-B', body: 'Second' })
      );

      first.resolve({ message_id: 'msg-real-A', message: 'Queued' });
      await sendA;

      // A's safety page carries B's row with fresher server fields.
      deps.fetchConversationPage.mockResolvedValue({
        conversation: [
          serverMsg({ message_id: 'msg-real-A', body: 'First' }),
          serverMsg({
            message_id: 'msg-real-B',
            _id: 'msg-real-B',
            body: 'Second',
            created_at: '2026-08-03T12:00:00.500Z',
            status: 'sent',
            sid: 'SM-B',
          }),
        ],
      });
      await timers[0].fn();

      // Dropping B's placeholder shifts indexes: the merge must still land
      // on B's row, not on whatever the stale index would have hit.
      expect(byMessageId(state, 'pending-uuid-2')).toBeUndefined();
      expect(byMessageId(state, 'msg-real-B')).toMatchObject({
        body: 'Second',
        status: 'sent',
        sid: 'SM-B',
      });
      expect(byMessageId(state, 'msg-real-A')).toMatchObject({
        body: 'First',
      });
      expect(byMessageId(state, 'msg-older')).toMatchObject({
        body: 'Earlier',
      });

      second.resolve({ message_id: 'msg-real-B', message: 'Queued' });
      await sendB;
    });
    it('never fakes an echo from an already-local same-body page row', async () => {
      const first = deferred();
      const second = deferred();
      const { service, deps, state, timers } = createHarness();
      deps.sendContactMessage
        .mockReturnValueOnce(first.promise)
        .mockReturnValueOnce(second.promise);

      // An earlier same-body send already settled; its row is rendered.
      state.conversation = [
        ...state.conversation,
        serverMsg({
          message_id: 'msg-earlier',
          _id: 'msg-earlier',
          body: 'Same body',
          created_at: '2026-08-03T11:59:57.000Z',
        }),
      ];

      const sendA = service.send(
        sendInput({
          payload: { contact_id: CONTACT, body: 'Trigger safety' },
          bodyText: 'Trigger safety',
        })
      );
      state.composerBody = 'Same body';
      const sendB = service.send(
        sendInput({
          payload: { contact_id: CONTACT, body: 'Same body' },
          bodyText: 'Same body',
        })
      );

      first.resolve({ message_id: 'msg-real-A', message: 'Queued' });
      await sendA;

      deps.fetchConversationPage.mockResolvedValue({
        conversation: [
          serverMsg({
            message_id: 'msg-earlier',
            _id: 'msg-earlier',
            body: 'Same body',
            created_at: '2026-08-03T11:59:57.000Z',
          }),
          serverMsg({ message_id: 'msg-real-A', body: 'Trigger safety' }),
        ],
      });
      await timers[0].fn();

      // The historical row must not claim B: its genuine POST failure still
      // surfaces and restores the text for a retry.
      second.reject(new Error('boom'));
      await sendB;

      expectToast(deps, 'error');
      expect(state.composerBody).toBe('Same body');
      expect(state.drafts[CONTACT]).toBe('Same body');
    });
    it('never fakes an echo from a page row older than the send', async () => {
      const first = deferred();
      const second = deferred();
      const { service, deps, state, timers } = createHarness();
      deps.sendContactMessage
        .mockReturnValueOnce(first.promise)
        .mockReturnValueOnce(second.promise);

      const sendA = service.send(
        sendInput({
          payload: { contact_id: CONTACT, body: 'Trigger safety' },
          bodyText: 'Trigger safety',
        })
      );
      state.composerBody = 'Same body';
      const sendB = service.send(
        sendInput({
          payload: { contact_id: CONTACT, body: 'Same body' },
          bodyText: 'Same body',
        })
      );

      first.resolve({ message_id: 'msg-real-A', message: 'Queued' });
      await sendA;

      // A same-body row created just before B's send (e.g. another tab's
      // send whose echo this client missed) — new locally, but older than
      // the send, so it cannot be B's echo.
      deps.fetchConversationPage.mockResolvedValue({
        conversation: [
          serverMsg({
            message_id: 'msg-foreign',
            _id: 'msg-foreign',
            body: 'Same body',
            created_at: '2026-08-03T11:59:58.000Z',
          }),
          serverMsg({ message_id: 'msg-real-A', body: 'Trigger safety' }),
        ],
      });
      await timers[0].fn();

      second.reject(new Error('boom'));
      await sendB;

      expectToast(deps, 'error');
      expect(state.composerBody).toBe('Same body');
      expect(state.drafts[CONTACT]).toBe('Same body');
      // The foreign row is real server data and still merges in.
      expect(byMessageId(state, 'msg-foreign')).toBeDefined();
    });
    it('does not regress a newer realtime status when merging the safety page', async () => {
      const { service, deps, state, timers } = createHarness();
      mockSuccess(deps);
      deps.fetchConversationPage.mockResolvedValue({
        conversation: [serverMsg({ status: 'queued' })],
      });

      await service.send(sendInput());
      // A realtime status event advanced the row after the page was fetched.
      state.conversation = state.conversation.map((m) =>
        m.message_id === 'msg-real-1'
          ? {
              ...m,
              status: 'delivered',
              delivered_at: '2026-08-03T12:00:05.000Z',
            }
          : m
      );
      await timers[0].fn();

      const row = byMessageId(state, 'msg-real-1');
      expect(row).toMatchObject({
        status: 'delivered',
        delivered_at: '2026-08-03T12:00:05.000Z',
      });
      expect(row).not.toHaveProperty('pending');
    });
  });
});
