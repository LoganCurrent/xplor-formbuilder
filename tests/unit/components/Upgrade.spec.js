import { mount } from '@vue/test-utils';
import Upgrade from '@/components/Upgrade.vue';
import authAxios from '@/api/AuthAxios';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));
jest.mock('@/event-bus', () => ({
  $on: jest.fn(),
  $off: jest.fn(),
  $emit: jest.fn(),
}));

describe('Upgrade.vue', () => {
  const billingResponse = {
    billing_contacts: 100,
    tier: { english: 'Starter', monthly: 9900 },
    billing_metadata: { card_last_four: '4242' },
  };

  beforeEach(() => {
    delete window.location;
    window.location = { href: '' };
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('upgrades account via authAxios when Upgrade Account is clicked', async () => {
    setupIntegrationsAuthAxiosGet(
      { 'accounts/billing': billingResponse },
      { mergeDefaults: true }
    );
    setupIntegrationsAuthAxiosPost({
      'accounts/billing/upgrade': { message: 'Account upgraded' },
    });

    const mocksOpts = createDefaultMocks();
    mocksOpts.mocks.$store.dispatch = jest.fn().mockResolvedValue({});

    const wrapper = mount(Upgrade, {
      ...mocksOpts,
      stubs: ['UpdateCardModal'],
    });

    await flushPromises();

    await wrapper.find('button').trigger('click');
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('accounts/billing/upgrade', {});
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Account upgraded',
    });
    expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith('refreshUser');
    expect(window.location.href).toBe('/settings/billing');
  });
});
