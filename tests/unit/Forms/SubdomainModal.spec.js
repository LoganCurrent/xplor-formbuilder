import { mount } from '@vue/test-utils';
import SubdomainModal from '@/components/Forms/SubdomainModal.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';
import authAxios from '@/api/AuthAxios';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';
import flushPromises from 'flush-promises';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('SubdomainModal.vue', () => {
  const subdomainProps = {
    loading: false,
    rules: {
      subdomain: [
        {
          validator: (value) => value && /^[0-9a-zA-Z-_]+$/.test(value),
          message:
            'A valid subdomain is required. Only alphanumeric characters, "-" and "_" are allowed.',
          trigger: 'change',
        },
      ],
      url: [
        {
          validator: (value) =>
            value &&
            /^(http:\/\/www\.|https:\/\/www\.|http:\/\/|https:\/\/)?[a-z0-9]+([-.]{1}[a-z0-9]+)*\.[a-z]{2,5}(:[0-9]{1,5})?(\/.*)?$/gm.test(
              value
            ),
          message: 'We need a valid url for your website.',
          trigger: 'change',
        },
      ],
    },
    account: {
      id: 3494,
      website_url: 'www.taurfit.com/x',
      metadata:
        '{"sms": true, "subdomain": "taurfit", "marianatek": {"site": "prod-demo-8s76d", "scope": "read:account write:account read:reservations write:reservations read:purchases write:purchases", "access_token": "29O4rQrZC2OQl8cVCLctOum0aHM9Zi", "refresh_token": "PB9kmJjgJwyDwn23IUuxJyA5cfia5g"}, "active_vendors": ["marianatek"], "new_contact_sync": true, "multi_location_sync": "false", "use_condition_engine": true, "use_legacy_landing_pages": false}',
    },
  };
  it('Renders properly from default state', async () => {
    const wrapper = mount(SubdomainModal, {
      propsData: { account: subdomainProps.account },
      ...createDefaultMocks(),
    });
    expect(
      wrapper.find('[data-test-main-header]').text().replace(/\s\s+/g, ' ')
    ).toBe('Hosted Page Setup');
    const closeIcon = wrapper
      .find('.btn-close-wrapper')
      .findComponent(ApolloIcon);
    expect(closeIcon.exists()).toBe(true);
    expect(closeIcon.props('icon')).toBe('xmark');
    expect(
      wrapper.find('[data-test-info-header]').text().replace(/\s\s+/g, ' ')
    ).toBe(
      'We need some information about your account before you can proceed'
    );
    expect(
      wrapper.find('[data-test-url-label]').text().replace(/\s\s+/g, ' ')
    ).toBe('Website URL');
    expect(wrapper.find('#subdomain').exists()).toBe(true);
    expect(
      wrapper.find('[data-test-subdomain-label]').text().replace(/\s\s+/g, ' ')
    ).toBe('Subdomain');
    expect(
      wrapper
        .find('[data-test-subdomain-explain-text]')
        .text()
        .replace(/\s\s+/g, ' ')
        .replace(/\s\s+/g, ' ')
    ).toBe(
      'It is common to use your own website domain for this. Your subdomain will be used to create your Hosted Pages URLs. Your URLs will be in the format of https://taurfit.brandbot.io. This is unique, lowercased and not editable once set.'
    );
    expect(
      wrapper.find('[data-test-save-button]').text().replace(/\s\s+/g, ' ')
    ).toBe('Save');
  });
  it('Renders properly user input', async () => {
    const wrapper = mount(SubdomainModal, {
      propsData: { account: subdomainProps.account },
      ...createDefaultMocks(),
    });
    // set hosted url
    const hostedUrlInput = wrapper.find('[data-test-url-input]');
    expect(hostedUrlInput.exists()).toBe(true);
    // set subdomain
    const subdomainInput = wrapper.find('[data-test-subdomain-input]');
    expect(subdomainInput.exists()).toBe(true);
  });

  it('updates account subdomain settings when Save is clicked', async () => {
    setupIntegrationsAuthAxiosPut({
      'accounts/3494': { message: 'Account updated' },
    });

    const reloadSpy = jest.fn();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { reload: reloadSpy },
    });

    const mocksOpts = createDefaultMocks();
    const wrapper = mount(SubdomainModal, {
      propsData: { account: subdomainProps.account },
      ...mocksOpts,
    });

    await wrapper.find('[data-test-save-button]').trigger('click');
    await flushPromises();

    expect(authAxios.put).toHaveBeenCalledWith('accounts/3494', {
      website_url: 'www.taurfit.com/x',
      subdomain: 'taurfit',
    });
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: { message: 'Account updated' },
    });
    expect(reloadSpy).toHaveBeenCalled();

    resetIntegrationsAuthAxiosMocks();
  });
});
