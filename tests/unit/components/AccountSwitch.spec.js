jest.mock('configcat-js', () => ({
  getClient: jest.fn().mockReturnValue({
    getValue: jest.fn(),
    forceRefresh: jest.fn(),
  }),
  PollingMode: {
    ManualPoll: {},
  },
  createConsoleLogger: jest.fn(),
}));

jest.mock('@/store', () => ({
  dispatch: jest.fn(),
  getters: {
    featureFlags: { multiAccountEnabled: false },
    accountContextId: null,
  },
}));

jest.mock('@/event-bus', () => ({
  __esModule: true,
  default: {
    $emit: jest.fn(),
  },
}));

import AccountSwitch from '@/components/AccountSwitch.vue';
import EventBus from '@/event-bus';
import store from '@/store';
import { shallowMount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('AccountSwitch.vue', () => {
  let wrapper;
  let mocksOpts;

  beforeEach(() => {
    jest.clearAllMocks();

    delete window.location;
    window.location = {
      href: '',
    };

    setupIntegrationsAuthAxiosGet({
      'users/memberships': { memberships: [] },
    });

    mocksOpts = createDefaultMocks();
    store.getters.featureFlags.multiAccountEnabled = false;
    store.getters.accountContextId = null;
    store.dispatch.mockResolvedValue();

    wrapper = shallowMount(AccountSwitch, {
      ...mocksOpts,
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('should remove campaignsState from sessionStorage when switchMembership is called successfully', async () => {
    sessionStorage.setItem('campaignsState', JSON.stringify({ some: 'state' }));
    expect(sessionStorage.getItem('campaignsState')).not.toBeNull();

    setupIntegrationsAuthAxiosPost({
      'users/switch-membership': { message: 'Success' },
    });

    store.dispatch.mockResolvedValue();

    wrapper.vm.switchMembership('account-id');

    await flushPromises();

    expect(sessionStorage.getItem('campaignsState')).toBeNull();
    expect(store.dispatch).toHaveBeenCalledWith('refreshUser');
    expect(store.dispatch).not.toHaveBeenCalledWith(
      'getConfigCat',
      expect.anything()
    );
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Success',
    });
    expect(EventBus.$emit).toHaveBeenCalledWith('account_switch.close');
    expect(window.location.href).toBe('/dashboard');
  });

  it('should handle errors in switchMembership', async () => {
    sessionStorage.setItem('campaignsState', JSON.stringify({ some: 'state' }));
    expect(sessionStorage.getItem('campaignsState')).not.toBeNull();

    const mockError = {
      response: {
        data: {
          message: 'Error occurred',
        },
      },
    };

    setupIntegrationsAuthAxiosPost({
      'users/switch-membership': () => {
        throw mockError;
      },
    });

    wrapper.vm.switchMembership('account-id');

    await flushPromises();

    expect(sessionStorage.getItem('campaignsState')).not.toBeNull();
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'error',
      message: mockError,
    });
  });

  it('should redirect to dashboard', async () => {
    setupIntegrationsAuthAxiosPost({
      'users/switch-membership': { message: 'Success' },
    });

    wrapper = shallowMount(AccountSwitch, {
      ...mocksOpts,
    });

    store.dispatch.mockResolvedValue();

    wrapper.vm.switchMembership('account-id');

    await flushPromises();

    expect(store.dispatch).toHaveBeenCalledWith('refreshUser');
    expect(store.dispatch).not.toHaveBeenCalledWith(
      'getConfigCat',
      expect.anything()
    );
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Success',
    });
    expect(EventBus.$emit).toHaveBeenCalledWith('account_switch.close');
    expect(window.location.href).toBe('/dashboard');
  });

  describe('with multiAccountEnabled on', () => {
    const mountWithFlag = (route, storeOverrides = {}) => {
      const opts = createDefaultMocks(
        { featureFlags: { multiAccountEnabled: true }, ...storeOverrides },
        {
          $route: { path: '/dashboard', query: {}, params: {}, ...route },
        }
      );
      return { wrapper: shallowMount(AccountSwitch, { ...opts }), opts };
    };

    beforeEach(() => {
      setupIntegrationsAuthAxiosPost({
        'users/switch-membership': { message: 'Success' },
      });
      store.dispatch.mockResolvedValue();
    });

    it('navigates to the new account URL via the router without a full reload', async () => {
      const { wrapper, opts } = mountWithFlag({
        path: '/1234/campaigns',
        params: { account_id: '1234' },
      });

      wrapper.vm.switchMembership(42);
      await flushPromises();

      expect(opts.mocks.$router.push).toHaveBeenCalledWith('/42/campaigns');
      expect(window.location.href).toBe('');
      expect(store.dispatch).toHaveBeenCalledWith('refreshUser');
      expect(store.dispatch).toHaveBeenCalledWith('getConfigCat', {
        accountId: 42,
      });
      expect(store.dispatch).toHaveBeenCalledWith('clearAccountScopedCaches');
      expect(EventBus.$emit).toHaveBeenCalledWith('account_switch.close');
    });

    it('closes without clearing caches when the active account is re-selected', async () => {
      const { wrapper, opts } = mountWithFlag(
        {
          path: '/42/campaigns',
          params: { account_id: '42' },
        },
        { state: { user: { current_account: { id: 42 } } } }
      );

      wrapper.vm.switchMembership(42);
      await flushPromises();

      expect(EventBus.$emit).toHaveBeenCalledWith('account_switch.close');
      expect(store.dispatch).not.toHaveBeenCalledWith('refreshUser');
      expect(store.dispatch).not.toHaveBeenCalledWith(
        'clearAccountScopedCaches'
      );
      expect(opts.mocks.$router.push).not.toHaveBeenCalled();
      expect(window.location.href).toBe('');
    });

    it('skips cache clear when SPA target matches the current path', () => {
      const { wrapper, opts } = mountWithFlag({
        path: '/42/campaigns',
        params: { account_id: '42' },
      });

      wrapper.vm.navigateAfterSwitch(42, { flagsReadyForTarget: true });

      expect(store.dispatch).not.toHaveBeenCalledWith(
        'clearAccountScopedCaches'
      );
      expect(opts.mocks.$router.push).not.toHaveBeenCalled();
    });

    it.each([
      [
        'gated settings tab',
        {
          path: '/1234/settings/product_mapping',
          params: { account_id: '1234', tab: 'product_mapping' },
        },
        {
          getters: {
            isHQ: false,
            currentUserActiveVendor: 'marianatek',
            isUIAVendor: false,
          },
        },
        '/42/dashboard',
      ],
      [
        'settings tab/type params',
        {
          path: '/1234/settings/billing',
          params: { account_id: '1234', tab: 'billing' },
        },
        {},
        '/42/settings/billing',
      ],
    ])(
      'navigates for %s',
      async (_label, route, storeOverrides, expected) => {
        const { wrapper, opts } = mountWithFlag(route, storeOverrides);

        wrapper.vm.switchMembership(42);
        await flushPromises();

        expect(opts.mocks.$router.push).toHaveBeenCalledWith(expected);
      }
    );

    it('hard-reloads when getConfigCat fails so stale prior-account flags are not reused', async () => {
      const { wrapper, opts } = mountWithFlag({
        path: '/1234/campaigns',
        params: { account_id: '1234' },
      });

      store.dispatch.mockImplementation(async (action) => {
        if (action === 'getConfigCat') {
          throw new Error('ConfigCat unavailable');
        }
      });

      wrapper.vm.switchMembership(42);
      await flushPromises();

      expect(store.dispatch).toHaveBeenCalledWith('getConfigCat', {
        accountId: 42,
      });
      expect(opts.mocks.$router.push).not.toHaveBeenCalled();
      expect(store.dispatch).not.toHaveBeenCalledWith(
        'clearAccountScopedCaches'
      );
      expect(window.location.href).toBe('/dashboard');
    });
  });
});
