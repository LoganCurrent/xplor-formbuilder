import { mount } from '@vue/test-utils';
import VendorField from '@/components/Forms/Form/Fields/VendorField.vue';
import authAxios from '@/api/AuthAxios';
import { createDefaultMocks, getWrapperProps } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';
import flushPromises from 'flush-promises';

jest.mock('@/api/AuthAxios');
jest.mock('@/event-bus');
describe('VendorField.vue', () => {
  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const vendorFieldProps = {
    fieldIndex: 0,
    fieldName: '',
    placeholder: '',
    include: false,
    disabled: null,
    required: false,
    shadow: null,
    field: null,
    referral_types: [],
    model: false,
    req: false,
    day: null,
    month: null,
    year: null,
    days: null,
    months: null,
    vendorSyncSettings: null,
  };

  const renderVendorField = (propsData, mocksData = {}) => {
    return mount(VendorField, {
      propsData,
      ...createDefaultMocks(),
      data() {
        return mocksData;
      },
    });
  };
  it('Renders properly from birthday type in a default state', async () => {
    const wrapper = renderVendorField({
      ...vendorFieldProps,
      fieldName: 'birthday',
      placeholder: 'Birthday',
    });

    expect(wrapper.find('[data-test-birthday-placeholder]').text()).toBe(
      'Birthday'
    );
    expect(wrapper.find('[data-test-day-select]').exists()).toBe(true);
    expect(wrapper.find('[data-test-month-select]').exists()).toBe(true);
    expect(wrapper.find('[data-test-year-select]').exists()).toBe(true);
    expect(wrapper.find('[data-test-birthday-required-switch]').exists()).toBe(
      true
    );
    expect(wrapper.find('[data-test-include-switch]').exists()).toBe(true);
  });
  it('Renders properly from referral type in a default state', async () => {
    setupIntegrationsAuthAxiosGet({
      'accounts/mindbody/referral-types': {
        types: ['Friend', 'Web'],
      },
    });

    const wrapper = renderVendorField({
      ...vendorFieldProps,
      fieldName: 'referral_source',
      placeholder: 'Referral Source',
    });
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith(
      'accounts/mindbody/referral-types'
    );
    expect(wrapper.vm.referral_types).toEqual(['Friend', 'Web']);
    expect(wrapper.find('[data-test-referral-placeholder]').text()).toBe(
      'Referral Source'
    );
    expect(wrapper.find('[data-test-referral-select]').exists()).toBe(true);
    expect(wrapper.find('[data-test-referral-required-switch]').exists()).toBe(
      true
    );
    expect(wrapper.find('[data-test-include-switch]').exists()).toBe(true);
  });
  it('Renders properly from password type in a default state', async () => {
    const wrapper = renderVendorField({
      ...vendorFieldProps,
      fieldName: 'password',
      placeholder: 'Password',
    });
    expect(wrapper.find('[data-test-placeholder]').text()).toBe('Password');
    expect(wrapper.find('[data-test-input]').exists()).toBe(true);
    expect(wrapper.find('[data-test-required-switch]').exists()).toBe(true);
    expect(wrapper.find('[data-test-include-switch]').exists()).toBe(true);
  });
  it('Renders properly from waiver type default state, include switch hidden', async () => {
    const wrapper = renderVendorField({
      ...vendorFieldProps,
      fieldName: 'waiver_signed',
      placeholder: 'Waiver',
      vendorSyncSettings: {
        active: true,
        vendor: 'marianatek',
        home_location: { default: false, default_location_id: 48059 },
      },
    });
    expect(wrapper.find('[data-test-field-placeholder-waiver]').exists()).toBe(
      true
    );
    expect(wrapper.find('[data-test-waiver-check]').exists()).toBe(true);
    expect(wrapper.find('[data-test-include-switch]').exists()).toBe(false);
    expect(wrapper.find('[data-test-field-placeholder-waiver]').text()).toBe(
      'Waiver'
    );
  });
  it('Renders properly from email and sms optin  default state, include switch hidden', async () => {
    const wrapper = renderVendorField({
      ...vendorFieldProps,
      fieldName: 'mt_opt_in_email',
      placeholder: 'Email Notifications',
      vendorSyncSettings: {
        active: true,
        vendor: 'marianatek',
        home_location: { default: false, default_location_id: 48059 },
      },
    });
    expect(wrapper.find('[data-test-opt-in-email]').exists()).toBe(true);
    expect(wrapper.find('[data-test-include-switch]').exists()).toBe(false);
    expect(wrapper.find('label').text()).toBe('Email Notifications');
  });
  it('Renders properly from email and sms optin  default state, include switch hidden', async () => {
    const wrapper = renderVendorField({
      ...vendorFieldProps,
      fieldName: 'mt_opt_in_sms',
      placeholder: 'SMS Notifications',
      vendorSyncSettings: {
        active: true,
        vendor: 'marianatek',
        home_location: { default: false, default_location_id: 48059 },
      },
    });

    expect(wrapper.find('[data-test-opt-in-sms]').exists()).toBe(true);
    expect(wrapper.find('label').text()).toBe('SMS Notifications');
    expect(wrapper.find('[data-test-include-switch]').exists()).toBe(false);
  });
  it('Renders properly from terms and services default state, include switch hidden', async () => {
    const newProps = Object.assign({}, vendorFieldProps);
    newProps.fieldName = 'mt_terms_and_service';
    newProps.placeholder = 'Terms and Conditions';

    const wrapper = renderVendorField(
      {
        ...vendorFieldProps,
        fieldName: 'mt_terms_and_service',
        placeholder: 'Terms and Conditions',
        vendorSyncSettings: {
          active: true,
          vendor: 'marianatek',
          home_location: { default: false, default_location_id: 48059 },
        },
      },
      {
        termsAndServiceUrlsMT: {
          terms_of_service_url:
            'https://www.brandbot.com/legal/terms-of-service',
          privacy_policy_url: 'https://www.brandbot.com/legal/privacy-policy',
        },
      }
    );

    jest.mock('axios', () => ({
      get: () =>
        Promise.resolve({
          data: {
            terms_of_service_url:
              'https://www.brandbot.com/legal/terms-of-service',
            privacy_policy_url: 'https://www.brandbot.com/legal/privacy-policy',
          },
        }),
    }));

    expect(wrapper.find('[data-test-terms-and-conditions]').exists()).toBe(
      true
    );
    expect(wrapper.find('label').text()).toBe('Terms and Conditions');
    const termsUrl = wrapper
      .findAll('[data-test-terms-and-conditions-text] a')
      .at(0);
    expect(termsUrl.attributes().href).toBe(
      'https://www.brandbot.com/legal/terms-of-service'
    );
    expect(wrapper.find('[data-test-terms-and-conditions-text]').exists()).toBe(
      true
    );
    const serviceUrl = wrapper
      .findAll('[data-test-terms-and-conditions-text] a')
      .at(1);
    expect(serviceUrl.attributes().href).toBe(
      'https://www.brandbot.com/legal/privacy-policy'
    );
    expect(wrapper.find('[data-test-terms-and-conditions-text]').exists()).toBe(
      true
    );
  });

  it('disables the include switch when field is disabled', () => {
    const wrapper = renderVendorField({
      ...vendorFieldProps,
      fieldName: 'birthday_day',
      include: true,
      disabled: true,
    });

    const includeSwitch = wrapper.find('[data-test-include-switch]');
    // the include switch should exist
    expect(includeSwitch.exists()).toBe(true);
    // the include switch should be disabled
    expect(getWrapperProps(includeSwitch).disabled).toBe(true);
  });
});
