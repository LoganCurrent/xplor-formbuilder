import { mount } from '@vue/test-utils';
import AdminSubscription from '@/components/Settings/AdminSubscription.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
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

describe('AdminSubscription.vue', () => {
  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('cancels a subscription via authAxios when Cancel is clicked', async () => {
    setupIntegrationsAuthAxiosGet(
      {
        'accounts/billing': {
          subscription: { none: false, subscription_name: 'Monthly' },
          tier: null,
          billing_metadata: null,
          billing_contacts: 0,
        },
        'accounts/admin-billing': {
          subscriptions: [
            {
              id: 'sub_123',
              subscription_id: 'sub_123',
              name: 'Pro',
              amount: 1000,
              created: '2024-01-01',
            },
          ],
          customer_url: 'https://stripe.com/customer',
        },
      },
      { mergeDefaults: true }
    );
    setupIntegrationsAuthAxiosPost({
      'accounts/admin-billing/cancel': { message: 'Subscription cancelled' },
    });

    const mocksOpts = createDefaultMocks();
    const wrapper = mount(AdminSubscription, {
      ...mocksOpts,
    });

    await flushPromises();

    const cancelButton = wrapper
      .findAllComponents(ApolloButton)
      .filter((btn) => btn.text().trim() === 'Cancel')
      .at(0);
    expect(cancelButton.exists()).toBe(true);
    await cancelButton.trigger('click');
    await flushPromises();

    expect(mocksOpts.mocks.$confirm).toHaveBeenCalled();
    expect(authAxios.post).toHaveBeenCalledWith(
      'accounts/admin-billing/cancel',
      { subscription_id: 'sub_123' }
    );
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: { message: 'Subscription cancelled' },
    });
  });
});
