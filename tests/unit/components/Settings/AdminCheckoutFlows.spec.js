import { mount } from '@vue/test-utils';
import AdminCheckoutFlows from '@/components/Settings/AdminCheckoutFlows.vue';
import authAxios from '@/api/AuthAxios';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('AdminCheckoutFlows.vue', () => {
  beforeEach(() => {
    jest.spyOn(window, 'confirm').mockReturnValue(true);
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    jest.restoreAllMocks();
  });

  it('edits subdomain via authAxios when Change is clicked', async () => {
    setupIntegrationsAuthAxiosPost({
      'accounts/subdomain': { message: 'Subdomain updated' },
    });

    const mocksOpts = createDefaultMocks({
      getters: { currentAccountSubdomain: 'myshop' },
      state: {
        user: {
          current_account: {
            id: 1,
            website_url: 'https://example.com',
            checkout_enabled: true,
          },
        },
      },
    });
    mocksOpts.mocks.$store.dispatch = jest.fn().mockResolvedValue({});

    const wrapper = mount(AdminCheckoutFlows, {
      ...mocksOpts,
    });

    await wrapper.setData({ subdomain: 'newshop' });
    await wrapper
      .findAll('button')
      .filter((btn) => btn.text() === 'Change')
      .at(0)
      .trigger('click');
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('accounts/subdomain', {
      subdomain: 'newshop',
    });
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Subdomain updated',
    });
    expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith('refreshUser');
  });

  it('re-validates the URL account after a subdomain edit when it differs from the session account', async () => {
    setupIntegrationsAuthAxiosPost({
      'accounts/subdomain': { message: 'Subdomain updated' },
    });

    const mocksOpts = createDefaultMocks({
      featureFlags: { multiAccountEnabled: true },
      getters: {
        currentAccountSubdomain: 'myshop',
        accountContextId: 999,
        contextAccount: { id: 999, checkout_enabled: true },
      },
      state: {
        user: { current_account: { id: 7, checkout_enabled: true } },
      },
    });
    mocksOpts.mocks.$store.dispatch = jest.fn().mockResolvedValue({});

    const wrapper = mount(AdminCheckoutFlows, { ...mocksOpts });

    await wrapper.setData({ subdomain: 'newshop' });
    await wrapper
      .findAll('button')
      .filter((btn) => btn.text() === 'Change')
      .at(0)
      .trigger('click');
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('accounts/subdomain', {
      subdomain: 'newshop',
    });
    expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith(
      'validateRouteAccount',
      { accountId: 999, refresh: true }
    );
    wrapper.unmount();
  });

  it('activates checkout for the session account without re-validating a route account', async () => {
    setupIntegrationsAuthAxiosPost({
      'checkout-flows/activate': { message: 'Checkout activated' },
    });

    const mocksOpts = createDefaultMocks({
      getters: { currentAccountSubdomain: 'myshop' },
      state: {
        user: {
          current_account: {
            id: 1,
            website_url: 'https://example.com',
            liability_waiver: true,
            checkout_enabled: false,
          },
        },
      },
    });
    mocksOpts.mocks.$store.dispatch = jest.fn().mockResolvedValue({});

    const wrapper = mount(AdminCheckoutFlows, { ...mocksOpts });

    await wrapper
      .findAll('button')
      .filter((btn) => btn.text() === 'Activate for this account')
      .at(0)
      .trigger('click');
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('checkout-flows/activate', {
      account_id: 1,
    });
    expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith('refreshUser');
    // Same account: no route-account re-validation needed.
    expect(mocksOpts.mocks.$store.dispatch).not.toHaveBeenCalledWith(
      'validateRouteAccount',
      expect.anything()
    );
  });

  it('activation card and write both follow the URL account when it differs from the session account', async () => {
    setupIntegrationsAuthAxiosPost({
      'checkout-flows/activate': { message: 'Checkout activated' },
    });

    const mocksOpts = createDefaultMocks({
      featureFlags: { multiAccountEnabled: true },
      getters: {
        currentAccountSubdomain: 'myshop',
        // URL account differs from the session account and is not yet activated.
        accountContextId: 999,
        contextAccount: {
          id: 999,
          website_url: 'https://url-account.example',
          liability_waiver: true,
          checkout_enabled: false,
        },
      },
      state: {
        user: {
          current_account: {
            id: 1,
            website_url: null,
            liability_waiver: false,
            checkout_enabled: true,
          },
        },
      },
    });
    mocksOpts.mocks.$store.dispatch = jest.fn().mockResolvedValue({});

    const wrapper = mount(AdminCheckoutFlows, { ...mocksOpts });

    // Card reflects the URL account (has website + waiver, not yet enabled), so
    // the Activate button is shown even though the session account is enabled.
    expect(wrapper.text()).toContain('This Account has a Website URL.');
    expect(wrapper.text()).toContain('This Account has a Liability Waiver.');
    const activateButton = wrapper
      .findAll('button')
      .filter((btn) => btn.text() === 'Activate for this account');
    expect(activateButton.length).toBe(1);

    await activateButton.at(0).trigger('click');
    await flushPromises();

    // Write targets the URL account id, not the session account.
    expect(authAxios.post).toHaveBeenCalledWith('checkout-flows/activate', {
      account_id: 999,
    });
    expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith('refreshUser');
    // The URL account payload is re-validated so the card is not left stale.
    expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith(
      'validateRouteAccount',
      { accountId: 999, refresh: true }
    );
  });
});
