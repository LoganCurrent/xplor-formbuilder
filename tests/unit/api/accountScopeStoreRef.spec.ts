import { describe, expect, it } from '@jest/globals';
import {
  getAccountScopeStore,
  setAccountScopeStore,
} from '@/api/accountScopeStoreRef';

describe('accountScopeStoreRef', () => {
  it('stores and clears the bound store reference', () => {
    const store = {
      getters: {
        featureFlags: { multiAccountEnabled: true },
        routeAccountId: '99',
      },
    };

    setAccountScopeStore(store);
    expect(getAccountScopeStore()).toBe(store);

    setAccountScopeStore(null);
    expect(getAccountScopeStore()).toBeNull();
  });
});
