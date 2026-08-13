jest.mock('@/store', () => ({
  __esModule: true,
  default: {
    getters: {
      featureFlags: { multiAccountEnabled: false },
      accountContextId: null,
    },
    state: {
      user: { current_account: { id: 7 } },
    },
    dispatch: jest.fn().mockResolvedValue(undefined),
  },
}));

import store from '@/store';
import {
  buildAccountScopedHref,
  buildAccountScopedHrefAfterSwitch,
  ensureMultiAccountRecoveryEnabled,
  navigateIfDifferent,
} from '@/utils/router';

function setStore({ multiAccountEnabled = false, accountContextId = null }) {
  store.getters.featureFlags = { multiAccountEnabled };
  store.getters.accountContextId = accountContextId;
}

beforeEach(() => {
  setStore({ multiAccountEnabled: false, accountContextId: null });
  store.state.user = { current_account: { id: 7 } };
  store.dispatch.mockClear();
  store.dispatch.mockResolvedValue(undefined);
});

describe('buildAccountScopedHref', () => {
  it('returns the flat path unchanged when the flag is off', () => {
    setStore({ multiAccountEnabled: false, accountContextId: 42 });
    expect(buildAccountScopedHref('/dashboard')).toBe('/dashboard');
  });

  it('prefixes with accountContextId when the flag is on', () => {
    setStore({ multiAccountEnabled: true, accountContextId: 42 });
    expect(buildAccountScopedHref('/dashboard')).toBe('/42/dashboard');
  });

  it('prefers an explicit account id over accountContextId', () => {
    setStore({ multiAccountEnabled: true, accountContextId: 42 });
    expect(buildAccountScopedHref('/dashboard', { accountId: 7 })).toBe(
      '/7/dashboard'
    );
  });

  it('leaves agnostic paths flat even with the flag on', () => {
    setStore({ multiAccountEnabled: true, accountContextId: 42 });
    expect(buildAccountScopedHref('/login')).toBe('/login');
    expect(buildAccountScopedHref('/signup')).toBe('/signup');
  });

  it('is a no-op when there is no account id to prefix with', () => {
    setStore({ multiAccountEnabled: true, accountContextId: null });
    expect(buildAccountScopedHref('/dashboard')).toBe('/dashboard');
  });
});

describe('buildAccountScopedHrefAfterSwitch', () => {
  it('re-evaluates ConfigCat for the target account when leaving a flag-on account', async () => {
    setStore({ multiAccountEnabled: true, accountContextId: 42 });
    store.dispatch.mockImplementation(async (action) => {
      if (action === 'getConfigCat') {
        store.getters.featureFlags.multiAccountEnabled = false;
      }
    });

    await expect(
      buildAccountScopedHrefAfterSwitch('/dashboard', { accountId: 7 })
    ).resolves.toBe('/dashboard');

    expect(store.dispatch).toHaveBeenCalledWith('getConfigCat', {
      accountId: 7,
    });
  });

  it('emits a prefixed href when the target account keeps the flag on', async () => {
    setStore({ multiAccountEnabled: true, accountContextId: 42 });
    store.dispatch.mockImplementation(async (action) => {
      if (action === 'getConfigCat') {
        store.getters.featureFlags.multiAccountEnabled = true;
      }
    });

    await expect(
      buildAccountScopedHrefAfterSwitch('/dashboard', { accountId: 7 })
    ).resolves.toBe('/7/dashboard');

    expect(store.dispatch).toHaveBeenCalledWith('getConfigCat', {
      accountId: 7,
    });
  });

  it('does not pass an account override when leaving a flag-off account', async () => {
    setStore({ multiAccountEnabled: false, accountContextId: null });
    store.dispatch.mockImplementation(async (action) => {
      if (action === 'getConfigCat') {
        store.getters.featureFlags.multiAccountEnabled = true;
        store.getters.accountContextId = 7;
      }
    });

    await expect(
      buildAccountScopedHrefAfterSwitch('/dashboard', { accountId: 7 })
    ).resolves.toBe('/7/dashboard');

    expect(store.dispatch).toHaveBeenCalledWith('getConfigCat', undefined);
  });

  it('returns the flat path when getConfigCat fails instead of rejecting', async () => {
    setStore({ multiAccountEnabled: true, accountContextId: 42 });
    store.dispatch.mockImplementation(async (action) => {
      if (action === 'getConfigCat') {
        throw new Error('ConfigCat unavailable');
      }
    });

    await expect(
      buildAccountScopedHrefAfterSwitch('/dashboard', { accountId: 7 })
    ).resolves.toBe('/dashboard');

    expect(store.dispatch).toHaveBeenCalledWith('getConfigCat', {
      accountId: 7,
    });
  });
});

describe('ensureMultiAccountRecoveryEnabled', () => {
  it('returns true immediately when the URL-targeted flag is already on', async () => {
    setStore({ multiAccountEnabled: true });

    await expect(ensureMultiAccountRecoveryEnabled(store)).resolves.toBe(true);
    expect(store.dispatch).not.toHaveBeenCalled();
  });

  it('peeks multiAccountEnabled for the session account without getConfigCat', async () => {
    setStore({ multiAccountEnabled: false });
    store.dispatch.mockResolvedValue(true);

    await expect(ensureMultiAccountRecoveryEnabled(store)).resolves.toBe(true);
    expect(store.dispatch).toHaveBeenCalledWith('peekMultiAccountEnabled', {
      accountId: 7,
    });
    expect(store.dispatch).not.toHaveBeenCalledWith(
      'getConfigCat',
      expect.anything()
    );
  });

  it('returns false when the session account is also not enrolled', async () => {
    setStore({ multiAccountEnabled: false });
    store.dispatch.mockResolvedValue(false);

    await expect(ensureMultiAccountRecoveryEnabled(store)).resolves.toBe(false);
    expect(store.dispatch).toHaveBeenCalledWith('peekMultiAccountEnabled', {
      accountId: 7,
    });
  });

  it('returns false when there is no session account to fall back to', async () => {
    setStore({ multiAccountEnabled: false });
    store.state.user = { current_account: null };

    await expect(ensureMultiAccountRecoveryEnabled(store)).resolves.toBe(false);
    expect(store.dispatch).not.toHaveBeenCalled();
  });
});

describe('navigateIfDifferent', () => {
  it('does not navigate when the target path matches the current route', () => {
    const push = jest.fn();
    const router = { push };
    const route = { path: '/settings/account' };

    navigateIfDifferent(router, route, '/settings/account');

    expect(push).not.toHaveBeenCalled();
  });

  it('navigates when the target path differs from the current route', () => {
    const push = jest.fn().mockResolvedValue(undefined);
    const router = { push };
    const route = { path: '/settings/account' };

    navigateIfDifferent(router, route, '/settings/billing');

    expect(push).toHaveBeenCalledWith('/settings/billing');
  });

  it('swallows navigation errors from router.push', async () => {
    const push = jest.fn().mockRejectedValue(new Error('NavigationDuplicated'));
    const router = { push };
    const route = { path: '/settings/account' };

    navigateIfDifferent(router, route, '/settings/billing');

    await Promise.resolve();

    expect(push).toHaveBeenCalledWith('/settings/billing');
  });

  it('does not throw when router.push returns undefined', () => {
    const push = jest.fn().mockReturnValue(undefined);
    const router = { push };
    const route = { path: '/settings/account' };

    expect(() =>
      navigateIfDifferent(router, route, '/settings/billing')
    ).not.toThrow();
    expect(push).toHaveBeenCalledWith('/settings/billing');
  });

  it('pushes the account-prefixed path when the flag is on', () => {
    setStore({ multiAccountEnabled: true, accountContextId: 42 });
    const push = jest.fn().mockResolvedValue(undefined);
    const router = { push };
    const route = { path: '/42/account/templates' };

    navigateIfDifferent(router, route, '/account/tags');

    expect(push).toHaveBeenCalledWith('/42/account/tags');
  });

  it('does not re-navigate when already on the prefixed target with the flag on', () => {
    setStore({ multiAccountEnabled: true, accountContextId: 42 });
    const push = jest.fn();
    const router = { push };
    const route = { path: '/42/account/templates' };

    navigateIfDifferent(router, route, '/account/templates');

    expect(push).not.toHaveBeenCalled();
  });
});
