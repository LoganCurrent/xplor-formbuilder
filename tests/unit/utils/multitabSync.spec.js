import refreshAllContexts, { multitabChannel } from '@/utils/multitabSync';
import { setAccountScopeStore } from '@/api/accountScopeStoreRef';

function setMultiAccountEnabled(multiAccountEnabled) {
  setAccountScopeStore({
    getters: { featureFlags: { multiAccountEnabled } },
  });
}

describe('multitabSync.js', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setAccountScopeStore(null);
    window.location = {
      href: 'https://example.com/1/dashboard',
      assign: jest.fn(),
    };
  });

  afterEach(() => {
    setAccountScopeStore(null);
  });

  describe('with flag off (legacy behavior)', () => {
    it('emits context::refresh event when the account is switched', () => {
      setMultiAccountEnabled(false);
      refreshAllContexts();
      const [[event]] = multitabChannel.postMessage.mock.calls;
      expect(event).toEqual({ type: 'context::refresh' });
    });

    it('reloads the tab when a context::refresh message is received', () => {
      setMultiAccountEnabled(false);
      multitabChannel.onmessage({ data: { type: 'context::refresh' } });
      expect(window.location.assign).toHaveBeenCalledWith(window.location.href);
    });

    it('emits when no store is bound (defaults to legacy behavior)', () => {
      refreshAllContexts();
      expect(multitabChannel.postMessage).toHaveBeenCalledWith({
        type: 'context::refresh',
      });
    });
  });

  describe('with flag on (per-tab account context)', () => {
    it('does not post a context::refresh other tabs would apply', () => {
      setMultiAccountEnabled(true);
      refreshAllContexts();
      expect(multitabChannel.postMessage).not.toHaveBeenCalled();
    });

    it('ignores an incoming context::refresh message (no reload)', () => {
      setMultiAccountEnabled(true);
      multitabChannel.onmessage({ data: { type: 'context::refresh' } });
      expect(window.location.assign).not.toHaveBeenCalled();
    });
  });
});
