jest.mock('@sentry/vue', () => ({
  __esModule: true,
  captureException: jest.fn(),
}));

jest.mock('@/utils/setIntercomVisibility', () => ({
  setIntercomVisibility: jest.fn(),
}));

jest.mock('@/utils/multitabSync.js', () => ({
  __esModule: true,
  default: jest.fn(),
}));

jest.mock('@/utils/growth-hub-href-to-vue', () => ({
  GrowthHubHref2Vue: jest.fn(),
}));

jest.mock('@/api', () => ({
  getMemberships: jest.fn(),
  switchMembership: jest.fn(),
  logoutUser: jest.fn(),
}));

jest.mock('@/utils/bridgeAccountChange', () => {
  const actual = jest.requireActual('@/utils/bridgeAccountChange');
  return {
    ...actual,
    isBridgeEmbedded: jest.fn(() => false),
  };
});

import App from '@/App.vue';
import * as api from '@/api';
import { isBridgeEmbedded } from '@/utils/bridgeAccountChange';
import refreshAllContexts from '@/utils/multitabSync.js';
import { setIntercomVisibility } from '@/utils/setIntercomVisibility';
import * as Sentry from '@sentry/vue';
import { shallowMount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';

const campaignsRoute = (accountId = '9') => ({
  path: `/${accountId}/campaigns`,
  params: { account_id: String(accountId) },
  query: {},
});

const mountApp = (storeOverrides = {}, additionalMocks = {}) => {
  const opts = createDefaultMocks(
    {
      ...storeOverrides,
      getters: { isLoggedIn: false, ...(storeOverrides.getters || {}) },
    },
    { $isGrowthHubActive: true, ...additionalMocks }
  );
  return { wrapper: shallowMount(App, { ...opts }), opts };
};

const mountForBridgeSelect = async (route = campaignsRoute(), getters = {}) => {
  const result = mountApp(
    { featureFlags: { multiAccountEnabled: true }, getters },
    { $route: route }
  );
  await flushPromises();
  result.opts.mocks.$router.push.mockClear();
  api.getMemberships.mockResolvedValue({
    memberships: [{ id: 42, name: 'Acme' }],
  });
  api.switchMembership.mockResolvedValue({ message: 'ok' });
  result.opts.mocks.$store.dispatch.mockResolvedValue();
  return result;
};

describe('App.vue account-change navigation (BTQ2-102)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    isBridgeEmbedded.mockReturnValue(false);
    delete window.XplBridge;
    delete window.location;
    window.location = { href: '', pathname: '/' };
    window.heap = { load: jest.fn() };
  });

  describe('Bridge — account-select', () => {
    it('does not attach a listener when standalone', async () => {
      const on = jest.fn();
      window.XplBridge = { on };
      const { wrapper } = mountApp({
        featureFlags: { multiAccountEnabled: true },
      });
      await flushPromises();
      expect(on).not.toHaveBeenCalled();
      wrapper.unmount();
    });

    it('subscribes and navigates when embedded and flag on', async () => {
      isBridgeEmbedded.mockReturnValue(true);
      let bridgeHandler;
      window.XplBridge = {
        on: jest.fn((_e, cb) => {
          bridgeHandler = cb;
          return jest.fn();
        }),
      };
      const { wrapper, opts } = await mountForBridgeSelect();

      expect(window.XplBridge.on).toHaveBeenCalledWith(
        'account-select',
        expect.any(Function)
      );
      opts.mocks.$store.dispatch.mockClear();
      opts.mocks.$store.dispatch.mockResolvedValue();
      bridgeHandler({ av_and_id: 'brandbot:42' });
      await flushPromises();

      expect(api.switchMembership).toHaveBeenCalledWith({ account_id: 42 });
      const actions = opts.mocks.$store.dispatch.mock.calls.map((c) => c[0]);
      expect(actions).toEqual(
        expect.arrayContaining([
          'refreshUser',
          'getConfigCat',
          'clearAccountScopedCaches',
        ])
      );
      expect(actions.indexOf('refreshUser')).toBeLessThan(
        actions.indexOf('getConfigCat')
      );
      expect(opts.mocks.$store.dispatch).toHaveBeenCalledWith('getConfigCat', {
        accountId: 42,
      });
      expect(opts.mocks.$router.push).toHaveBeenCalledWith('/42/campaigns');
      expect(refreshAllContexts).not.toHaveBeenCalled();
      wrapper.unmount();
    });

    it('applies Intercom from target flags after getConfigCat', async () => {
      const { wrapper, opts } = await mountForBridgeSelect();
      setIntercomVisibility.mockClear();
      opts.mocks.$store.state.featureFlags.intercomActiveVendor = false;
      opts.mocks.$store.dispatch.mockImplementation(async (action) => {
        if (action === 'getConfigCat') {
          opts.mocks.$store.state.featureFlags.intercomActiveVendor = true;
        }
      });

      await wrapper.vm.onBridgeAccountSelect({ av_and_id: 'brandbot:42' });

      expect(setIntercomVisibility).toHaveBeenCalledWith(true);
      expect(opts.mocks.$router.push).toHaveBeenCalledWith('/42/campaigns');
      wrapper.unmount();
    });

    it('falls back to dashboard when post-refresh settings deny the tab', async () => {
      const { wrapper, opts } = await mountForBridgeSelect(
        {
          path: '/9/settings/franchise_mapping',
          params: { account_id: '9', tab: 'franchise_mapping' },
          query: {},
        },
        {
          isHQ: true,
          isUIAVendor: false,
          currentUserActiveVendor: 'marianatek',
          isBrandBotAdmin: false,
        }
      );
      opts.mocks.$store.dispatch.mockImplementation(async (action) => {
        if (action === 'refreshUser') {
          opts.mocks.$store.getters.isHQ = false;
        }
      });

      await wrapper.vm.onBridgeAccountSelect({ av_and_id: 'brandbot:42' });

      expect(opts.mocks.$router.push).toHaveBeenCalledWith('/42/dashboard');
      wrapper.unmount();
    });

    it('is a no-op when the flag is off', async () => {
      const { wrapper, opts } = mountApp({
        featureFlags: { multiAccountEnabled: false },
      });
      await flushPromises();
      await wrapper.vm.onBridgeAccountSelect({ av_and_id: 'brandbot:42' });
      expect(api.getMemberships).not.toHaveBeenCalled();
      expect(opts.mocks.$router.push).not.toHaveBeenCalled();
      wrapper.unmount();
    });

    it('does not navigate when the payload cannot be mapped', async () => {
      const { wrapper, opts } = await mountForBridgeSelect();
      api.getMemberships.mockResolvedValue({
        memberships: [{ id: 5, name: 'Other' }],
      });
      await wrapper.vm.onBridgeAccountSelect({ xas_acct: 'unknown-uuid' });
      expect(opts.mocks.$router.push).not.toHaveBeenCalled();
      wrapper.unmount();
    });

    it('no-ops when Bridge re-emits the active account (preserves deep link)', async () => {
      // Resource routes are non-preservable: without the same-account guard,
      // buildAccountSwitchTarget would send the SPA to /42/dashboard.
      const resourceRoute = {
        path: '/42/campaigns/camp-uuid-1',
        params: { account_id: '42', uuid: 'camp-uuid-1' },
        query: {},
      };
      const { wrapper, opts } = mountApp(
        {
          featureFlags: { multiAccountEnabled: true },
          state: { user: { current_account: { id: 42 } } },
        },
        { $route: resourceRoute }
      );
      await flushPromises();
      opts.mocks.$router.push.mockClear();
      api.getMemberships.mockResolvedValue({
        memberships: [{ id: 42, name: 'Acme' }],
      });
      api.switchMembership.mockResolvedValue({ message: 'ok' });
      opts.mocks.$store.dispatch.mockResolvedValue();

      await wrapper.vm.onBridgeAccountSelect({ av_and_id: 'brandbot:42' });

      expect(api.switchMembership).not.toHaveBeenCalled();
      expect(opts.mocks.$store.dispatch).not.toHaveBeenCalledWith(
        'refreshUser'
      );
      expect(opts.mocks.$store.dispatch).not.toHaveBeenCalledWith(
        'clearAccountScopedCaches'
      );
      expect(opts.mocks.$router.push).not.toHaveBeenCalled();
      expect(window.location.href).toBe('');
      wrapper.unmount();
    });

    it.each([
      [
        'getConfigCat fails',
        async (opts) => {
          opts.mocks.$store.dispatch.mockImplementation(async (action) => {
            if (action === 'getConfigCat') {
              throw new Error('ConfigCat unavailable');
            }
          });
        },
        true,
      ],
      [
        'target leaves multi-account pilot',
        async (opts) => {
          opts.mocks.$store.dispatch.mockImplementation(async (action) => {
            if (action === 'getConfigCat') {
              opts.mocks.$store.getters.featureFlags.multiAccountEnabled = false;
            }
          });
        },
        false,
      ],
    ])('hard-reloads when %s', async (_label, setup, checkIntercom) => {
      const { wrapper, opts } = await mountForBridgeSelect();
      if (checkIntercom) setIntercomVisibility.mockClear();
      await setup(opts);

      await wrapper.vm.onBridgeAccountSelect({ av_and_id: 'brandbot:42' });

      expect(api.switchMembership).toHaveBeenCalledWith({ account_id: 42 });
      expect(opts.mocks.$router.push).not.toHaveBeenCalled();
      expect(window.location.href).toBe('/dashboard');
      if (checkIntercom) {
        expect(setIntercomVisibility).not.toHaveBeenCalled();
      }
      wrapper.unmount();
    });

    it('does not navigate when switchMembership fails', async () => {
      const { wrapper, opts } = await mountForBridgeSelect();
      api.switchMembership.mockRejectedValue(new Error('switch failed'));

      await wrapper.vm.onBridgeAccountSelect({ av_and_id: 'brandbot:42' });

      expect(opts.mocks.$store.dispatch).not.toHaveBeenCalledWith(
        'refreshUser'
      );
      expect(Sentry.captureException).toHaveBeenCalledWith(
        expect.any(Error),
        expect.objectContaining({
          tags: { feature: 'bridge', flow: 'account-select' },
        })
      );
      expect(opts.mocks.$router.push).not.toHaveBeenCalled();
      wrapper.unmount();
    });

    it('coalesces rapid selects onto the latest account only', async () => {
      const { wrapper, opts } = await mountForBridgeSelect(campaignsRoute('1'));
      const memberships = {
        memberships: [
          { id: 10, name: 'First' },
          { id: 20, name: 'Second' },
        ],
      };

      let resolveFirstMemberships;
      api.getMemberships
        .mockImplementationOnce(
          () =>
            new Promise((resolve) => {
              resolveFirstMemberships = resolve;
            })
        )
        .mockResolvedValueOnce(memberships);
      api.switchMembership.mockResolvedValue({ message: 'ok' });

      const first = wrapper.vm.onBridgeAccountSelect({
        av_and_id: 'brandbot:10',
      });
      const second = wrapper.vm.onBridgeAccountSelect({
        av_and_id: 'brandbot:20',
      });
      await flushPromises();
      expect(api.switchMembership).not.toHaveBeenCalled();

      resolveFirstMemberships(memberships);
      await Promise.all([first, second]);
      await flushPromises();

      expect(api.switchMembership).toHaveBeenCalledTimes(1);
      expect(api.switchMembership).toHaveBeenCalledWith({ account_id: 20 });
      expect(opts.mocks.$router.push).toHaveBeenCalledTimes(1);
      expect(opts.mocks.$router.push).toHaveBeenCalledWith('/20/campaigns');
      wrapper.unmount();
    });

    it('does not let a slower switchMembership overwrite a newer session', async () => {
      const { wrapper, opts } = await mountForBridgeSelect(campaignsRoute('1'));
      api.getMemberships.mockResolvedValue({
        memberships: [
          { id: 10, name: 'First' },
          { id: 20, name: 'Second' },
        ],
      });

      let resolveFirstSwitch;
      api.switchMembership
        .mockImplementationOnce(
          () =>
            new Promise((resolve) => {
              resolveFirstSwitch = resolve;
            })
        )
        .mockResolvedValue({ message: 'ok' });

      const first = wrapper.vm.onBridgeAccountSelect({
        av_and_id: 'brandbot:10',
      });
      await flushPromises();
      expect(api.switchMembership).toHaveBeenCalledWith({ account_id: 10 });

      const second = wrapper.vm.onBridgeAccountSelect({
        av_and_id: 'brandbot:20',
      });
      await flushPromises();
      expect(api.switchMembership).toHaveBeenCalledTimes(1);

      resolveFirstSwitch({ message: 'ok' });
      await Promise.all([first, second]);
      await flushPromises();

      expect(api.switchMembership).toHaveBeenNthCalledWith(2, {
        account_id: 20,
      });
      expect(opts.mocks.$router.push).toHaveBeenCalledWith('/20/campaigns');
      // Intermediate switch still refreshes Vuex so session/store stay aligned
      // if a later select fails; only the latest select navigates.
      expect(
        opts.mocks.$store.dispatch.mock.calls.filter(
          (c) => c[0] === 'refreshUser'
        )
      ).toHaveLength(2);
      expect(opts.mocks.$router.push).toHaveBeenCalledTimes(1);
      wrapper.unmount();
    });

    it('refreshes Vuex after switch even when a newer select supersedes navigation', async () => {
      // Regression: aborting between switchMembership and refreshUser left the
      // server session on the intermediate account while Vuex/URL stayed put.
      // If the pending select then exited early, that desync stuck.
      const { wrapper, opts } = await mountForBridgeSelect(campaignsRoute('1'));
      api.getMemberships.mockResolvedValue({
        memberships: [
          { id: 10, name: 'First' },
          { id: 20, name: 'Second' },
        ],
      });

      let resolveFirstSwitch;
      api.switchMembership.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirstSwitch = resolve;
          })
      );

      const first = wrapper.vm.onBridgeAccountSelect({
        av_and_id: 'brandbot:10',
      });
      await flushPromises();
      expect(api.switchMembership).toHaveBeenCalledWith({ account_id: 10 });

      // Newer select cannot be resolved to a BrandBot account id.
      const second = wrapper.vm.onBridgeAccountSelect({
        av_and_id: 'unknown:999',
      });
      await flushPromises();

      resolveFirstSwitch({ message: 'ok' });
      await Promise.all([first, second]);
      await flushPromises();

      expect(api.switchMembership).toHaveBeenCalledTimes(1);
      expect(opts.mocks.$store.dispatch).toHaveBeenCalledWith('refreshUser');
      expect(opts.mocks.$router.push).not.toHaveBeenCalled();
      expect(window.location.href).toBe('');
      wrapper.unmount();
    });

    it('navigates when a superseded select left store on the pending account', async () => {
      // Regression: in-flight select switches+refreshes then bails on stale;
      // pending select for the same account hit the same-account short-circuit
      // and also skipped navigate — URL stayed on the old account while
      // AuthAxios scoped by route.
      const { wrapper, opts } = await mountForBridgeSelect(campaignsRoute('1'));
      api.getMemberships.mockResolvedValue({
        memberships: [{ id: 10, name: 'Acme' }],
      });

      let resolveFirstSwitch;
      api.switchMembership.mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirstSwitch = resolve;
          })
      );
      opts.mocks.$store.dispatch.mockImplementation(async (action) => {
        if (action === 'refreshUser') {
          opts.mocks.$store.state.user = {
            ...(opts.mocks.$store.state.user || {}),
            current_account: { id: 10 },
          };
        }
      });

      const first = wrapper.vm.onBridgeAccountSelect({
        av_and_id: 'brandbot:10',
      });
      await flushPromises();
      expect(api.switchMembership).toHaveBeenCalledWith({ account_id: 10 });

      // Same account again — pending select must still fix the URL.
      const second = wrapper.vm.onBridgeAccountSelect({
        av_and_id: 'brandbot:10',
      });
      await flushPromises();

      resolveFirstSwitch({ message: 'ok' });
      await Promise.all([first, second]);
      await flushPromises();

      expect(api.switchMembership).toHaveBeenCalledTimes(1);
      expect(opts.mocks.$router.push).toHaveBeenCalledWith('/10/campaigns');
      expect(opts.mocks.$store.dispatch).toHaveBeenCalledWith('getConfigCat', {
        accountId: 10,
      });
      wrapper.unmount();
    });
  });
});
