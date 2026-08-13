import { mount } from '@vue/test-utils';
import Account from '@/components/Auth/Signup/Account.vue';
import authAxios from '@/api/AuthAxios';
import EventBus from '@/event-bus';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPost,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));
jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

describe('Signup/Account.vue', () => {
  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('creates an account via authAxios when Continue is clicked', async () => {
    setupIntegrationsAuthAxiosPost({
      accounts: {
        account: { id: 99, name: 'Acme Yoga' },
      },
    });

    const mocksOpts = createDefaultMocks({
      state: { user: { current_account: null } },
    });
    mocksOpts.mocks.$store.dispatch = jest.fn().mockResolvedValue({});

    const wrapper = mount(Account, {
      ...mocksOpts,
      propsData: { pikeToken: null },
    });

    await wrapper.setData({
      account: {
        name: 'Acme Yoga',
        website: 'https://acme-yoga.com',
        type: 'Yoga',
        timezone: 'America/New_York',
      },
    });

    await wrapper.findComponent({ name: 'ApolloButton' }).trigger('click');
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('accounts', {
      name: 'Acme Yoga',
      website: 'https://acme-yoga.com',
      type: 'Yoga',
      timezone: 'America/New_York',
    });
    expect(EventBus.$emit).toHaveBeenCalledWith('signup.account.done', {
      id: 99,
      name: 'Acme Yoga',
    });
  });

  it('prefills from and updates the URL account (pikeToken) when it differs from the session account', async () => {
    setupIntegrationsAuthAxiosPut({
      'accounts/321': { message: 'Account updated' },
    });

    const mocksOpts = createDefaultMocks({
      featureFlags: { multiAccountEnabled: true },
      state: {
        user: {
          current_account: {
            id: 7,
            name: 'Session Co',
            website: 'https://session.example',
            type: 'Yoga',
            timezone: 'America/New_York',
          },
        },
      },
      getters: {
        // URL account differs from the session account and is the write target.
        accountContextId: 321,
        contextAccount: {
          id: 321,
          name: 'Path Co',
          website: 'https://path.example',
          type: 'Pilates',
          timezone: 'America/Chicago',
        },
      },
    });
    mocksOpts.mocks.$store.dispatch = jest.fn().mockResolvedValue({});

    const wrapper = mount(Account, {
      ...mocksOpts,
      propsData: { pikeToken: 'pike-token' },
    });

    // Form is seeded from the URL account, not the session account.
    expect(wrapper.vm.account).toMatchObject({
      name: 'Path Co',
      website: 'https://path.example',
      type: 'Pilates',
      timezone: 'America/Chicago',
    });

    await wrapper.findComponent({ name: 'ApolloButton' }).trigger('click');
    await flushPromises();

    // Write targets the URL account id with the URL account's prefilled details.
    expect(authAxios.put).toHaveBeenCalledWith('accounts/321', {
      name: 'Path Co',
      website: 'https://path.example',
      type: 'Pilates',
      timezone: 'America/Chicago',
    });
    expect(EventBus.$emit).toHaveBeenCalledWith('signup.account.done');
  });
});
