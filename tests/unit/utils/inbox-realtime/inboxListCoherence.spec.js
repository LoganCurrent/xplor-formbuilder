import {
  syncThreadsFromUnreadPage,
  syncUnreadThreadsFromAllPage,
} from '@/utils/inbox-realtime/inboxListCoherence';

const t = (key, body, extra = {}) => ({
  to: key,
  body,
  created_at: '2026-08-06T12:00:00Z',
  ...extra,
});

describe('inboxListCoherence (plan §8 F4)', () => {
  it('syncUnreadThreadsFromAllPage updates membership/preview for page keys only', () => {
    const next = syncUnreadThreadsFromAllPage(
      {
        a: t('a', 'fresh', { unread: true }),
        b: t('b', 'now read'),
      },
      {
        a: t('a', 'stale', { unread: true, created_at: '2026-08-06T10:00:00Z' }),
        b: t('b', 'was unread', { unread: true }),
        c: t('c', 'off-page', { unread: true }),
      },
      ['a']
    );

    expect(next).toEqual({
      a: t('a', 'fresh', { unread: true }),
      c: t('c', 'off-page', { unread: true }),
    });
    expect(
      syncUnreadThreadsFromAllPage({ b: t('b', 'read') }, { c: t('c', 'x') }, [])
    ).toBeNull();
  });

  it('syncThreadsFromUnreadPage updates overlapping All previews only', () => {
    const next = syncThreadsFromUnreadPage(
      {
        a: t('a', 'fresh unread', { conversation_id: 'c1', unread: true }),
        z: t('z', 'unread only', { unread: true }),
      },
      {
        a: t('a', 'stale all', { created_at: '2026-08-06T10:00:00Z' }),
        b: t('b', 'untouched'),
      }
    );

    expect(next).toEqual({
      a: t('a', 'fresh unread', { conversation_id: 'c1', unread: true }),
      b: t('b', 'untouched'),
    });
    expect(
      syncThreadsFromUnreadPage({ z: t('z', 'only') }, { a: t('a', 'all') })
    ).toBeNull();
  });
});
