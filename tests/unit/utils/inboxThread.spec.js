import { getThreadKey } from '@/utils/inboxThread';

describe('getThreadKey', () => {
  it('prefers the `to` field', () => {
    expect(
      getThreadKey({ to: '+15551112222', from: '+15553334444', contact_id: 7 })
    ).toBe('+15551112222');
  });

  it('falls back to `from` when `to` is missing', () => {
    expect(getThreadKey({ from: '+15553334444', contact_id: 7 })).toBe(
      '+15553334444'
    );
  });

  it('falls back to `contact_id` when phone fields are missing', () => {
    expect(getThreadKey({ contact_id: 7 })).toBe(7);
  });

  it('returns undefined for null/empty input', () => {
    expect(getThreadKey(null)).toBeUndefined();
    expect(getThreadKey({})).toBeUndefined();
  });
});
