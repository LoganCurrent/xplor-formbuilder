jest.mock('@/api', () => ({
  switchMembership: jest.fn(),
}));
jest.mock('@/utils/router', () => ({
  buildAccountScopedHrefAfterSwitch: jest.fn(),
}));

import AccountPicker from '@/components/Account/AccountPicker.vue';
import { switchMembership } from '@/api';
import { buildAccountScopedHrefAfterSwitch } from '@/utils/router';
import { shallowMount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';

const MEMBERSHIPS = [
  { id: 321, name: 'Acme' },
  { id: 654, name: 'Globex' },
];

function mountPicker({
  memberships = MEMBERSHIPS,
  query = {},
  dispatch,
  resolve,
  multiAccountEnabled = true,
  enrolled = true,
} = {}) {
  const mocksOpts = createDefaultMocks({
    getters: {
      memberships,
      isStaff: false,
      featureFlags: { multiAccountEnabled },
    },
  });

  // Differentiate the two actions selectAccount / loadMemberships dispatch:
  // `peekMultiAccountEnabled` decides the chosen account's enrollment, while
  // `fetchMemberships` just needs to resolve (memberships come from the getter).
  mocksOpts.mocks.$store.dispatch =
    dispatch ??
    jest.fn(async (action) =>
      action === 'peekMultiAccountEnabled' ? enrolled : memberships
    );
  mocksOpts.mocks.$route = { path: '/select-account', query };
  if (resolve) {
    mocksOpts.mocks.$router.resolve = resolve;
  }

  const wrapper = shallowMount(AccountPicker, { ...mocksOpts });
  return { wrapper, mocksOpts };
}

describe('AccountPicker.vue (Linear T52)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    sessionStorage.clear();
    switchMembership.mockResolvedValue({ message: 'ok' });
    buildAccountScopedHrefAfterSwitch.mockImplementation(async (path) => path);
  });

  it('fetches memberships on create and lists accessible accounts', async () => {
    const { wrapper, mocksOpts } = mountPicker();
    await flushPromises();

    expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith(
      'fetchMemberships'
    );

    const items = wrapper.findAll('.list-group-item');
    expect(items).toHaveLength(2);
    expect(wrapper.text()).toContain('Acme');
    expect(wrapper.text()).toContain('Globex');
  });

  it('peeks the chosen account then navigates to the prior deep path', async () => {
    const { wrapper, mocksOpts } = mountPicker({
      query: { redirect: '/campaigns' },
      resolve: jest.fn(() => ({ name: 'campaigns' })),
    });
    await flushPromises();

    await wrapper.vm.selectAccount(654);
    await flushPromises();

    // Enrollment is decided for the CHOSEN account, not the session account.
    expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith(
      'peekMultiAccountEnabled',
      { accountId: 654 }
    );
    // ConfigCat is retargeted to the chosen account before the SPA navigation,
    // so its per-account flags are not left stale.
    expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith(
      'getConfigCat',
      {
        accountId: 654,
      }
    );
    // Match AccountSwitch: drop prior-account Vuex caches before SPA push.
    expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith(
      'clearAccountScopedCaches'
    );
    expect(mocksOpts.mocks.$router.push).toHaveBeenCalledWith('/654/campaigns');
  });

  it('switches membership and hard-navigates for a non-enrolled account (avoids SPA guard re-interception)', async () => {
    const assignSpy = jest
      .spyOn(window.location, 'assign')
      .mockImplementation(() => {});
    buildAccountScopedHrefAfterSwitch.mockResolvedValue('/campaigns');
    const { wrapper, mocksOpts } = mountPicker({
      query: { redirect: '/campaigns' },
      enrolled: false,
      resolve: jest.fn((path) =>
        String(path).includes('campaigns')
          ? { name: 'campaigns' }
          : { name: 'NotFound' }
      ),
    });
    await flushPromises();

    await wrapper.vm.selectAccount(654);
    await flushPromises();

    expect(switchMembership).toHaveBeenCalledWith({ account_id: 654 });
    expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith('refreshUser');
    expect(buildAccountScopedHrefAfterSwitch).toHaveBeenCalledWith(
      '/campaigns',
      {
        accountId: 654,
      }
    );
    expect(assignSpy).toHaveBeenCalledWith('/campaigns');
    expect(mocksOpts.mocks.$router.push).not.toHaveBeenCalled();
    assignSpy.mockRestore();
  });

  it('clears campaignsState from sessionStorage when selecting an enrolled account', async () => {
    sessionStorage.setItem('campaignsState', JSON.stringify({ tab: 'archived' }));
    const { wrapper } = mountPicker({
      query: { redirect: '/campaigns' },
      resolve: jest.fn(() => ({ name: 'campaigns' })),
    });
    await flushPromises();

    await wrapper.vm.selectAccount(654);
    await flushPromises();

    expect(sessionStorage.getItem('campaignsState')).toBeNull();
  });

  it('does not clear campaignsState when the non-enrolled membership switch fails', async () => {
    sessionStorage.setItem('campaignsState', JSON.stringify({ tab: 'archived' }));
    switchMembership.mockRejectedValue('Switch failed');
    const { wrapper } = mountPicker({ enrolled: false });
    await flushPromises();

    await wrapper.vm.selectAccount(654);
    await flushPromises();

    expect(sessionStorage.getItem('campaignsState')).not.toBeNull();
  });

  it('surfaces an error and does not navigate when the membership switch fails', async () => {
    const assignSpy = jest
      .spyOn(window.location, 'assign')
      .mockImplementation(() => {});
    switchMembership.mockRejectedValue(new Error('nope'));
    const { wrapper, mocksOpts } = mountPicker({
      query: { redirect: '/campaigns' },
      enrolled: false,
    });
    await flushPromises();

    await wrapper.vm.selectAccount(654);
    await flushPromises();

    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'error',
      message: expect.any(Error),
    });
    expect(assignSpy).not.toHaveBeenCalled();
    expect(mocksOpts.mocks.$router.push).not.toHaveBeenCalled();
    assignSpy.mockRestore();
  });

  it('hard-navigates when the account-scoped parent is not registered yet', async () => {
    const assignSpy = jest
      .spyOn(window.location, 'assign')
      .mockImplementation(() => {});
    const { wrapper, mocksOpts } = mountPicker({
      query: { redirect: '/campaigns' },
      enrolled: true,
      multiAccountEnabled: false,
      resolve: jest.fn((path) =>
        String(path).startsWith('/654/')
          ? { name: 'NotFound' }
          : { name: 'campaigns' }
      ),
    });
    await flushPromises();

    await wrapper.vm.selectAccount(654);
    await flushPromises();

    expect(assignSpy).toHaveBeenCalledWith('/dashboard');
    expect(mocksOpts.mocks.$router.push).not.toHaveBeenCalled();
    assignSpy.mockRestore();
  });

  it('filters the account list by the search query', async () => {
    const { wrapper } = mountPicker();
    await flushPromises();

    wrapper.vm.query = 'globex';
    await wrapper.vm.$nextTick();

    const items = wrapper.findAll('.list-group-item');
    expect(items).toHaveLength(1);
    expect(items[0].text()).toContain('Globex');
  });

  it('shows an empty state when the user has no memberships', async () => {
    const { wrapper } = mountPicker({ memberships: [] });
    await flushPromises();

    expect(wrapper.findAll('.list-group-item')).toHaveLength(0);
    expect(wrapper.text()).toContain("don't have access to any accounts");
  });

  it('shows an error state when memberships fail to load', async () => {
    const { wrapper } = mountPicker({
      dispatch: jest.fn().mockRejectedValue(new Error('boom')),
    });
    await flushPromises();

    expect(wrapper.text()).toContain("couldn't load your accounts");
  });
});
