import AdminFeatureFlag from '@/components/Settings/AdminFeatureFlag.vue';
import authAxios from '@/api/AuthAxios';
import { mount } from '@vue/test-utils';
import { mockSuperAdminStore as mockStore } from './mocks'; // Import the mock store
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';
import flushPromises from 'flush-promises';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));
jest.mock('@/store', () => mockStore);

const createWrapper = (data = {}, props = {}) => {
  return mount(AdminFeatureFlag, {
    propsData: {
      ...props,
    },
    ...createDefaultMocks({
      getters: {
        activeVendor: 'marianatek',
        currentUserActiveVendor: 'marianatek',
        currentAccount: {
          id: 1234,
          metadata: JSON.stringify({
            add_on_configuration: {
              enable_utm_form_fields: data.enable_utm_form_fields,
              enable_utm_for_child_accounts: data.enable_utm_for_child_accounts,
            },
          }),
        },
        isBrandBotAdmin: true,
        isHQ: data.isHQ,
        isStaff: true,
        isUIAVendor: true,
        showBilling: false,
        featureFlags: {
          moveLandingPageSettings: true,
        },
      },
    }),
  });
};
it('Does render with Utm form fields and child accounts switches for HQ', async () => {
  const wrapper = createWrapper({
    enable_utm_form_fields: true,
    enable_utm_for_child_accounts: true,
    isHQ: true,
  });

  await nextTick();

  expect(wrapper.find('[data-test-utm-form-field-switch]').exists()).toBe(true);
  expect(wrapper.find('[data-test-child-sync-switch]').exists()).toBe(true);
});

it('Does not render with child accounts switches for Child Account', async () => {
  const wrapper = createWrapper({
    enable_utm_form_fields: true,
    enable_utm_for_child_accounts: true,
    isHQ: false,
  });

  await nextTick();

  expect(wrapper.find('[data-test-utm-form-field-switch]').exists()).toBe(true);
  expect(wrapper.find('[data-test-child-sync-switch]').exists()).toBe(false);
});

it('persists UTM add-on configuration when Save is clicked', async () => {
  setupIntegrationsAuthAxiosPut({
    'accounts/*/add-on-configuration': { message: 'Settings saved' },
  });

  const wrapper = createWrapper({
    enable_utm_form_fields: false,
    enable_utm_for_child_accounts: false,
    isHQ: true,
  });

  await nextTick();
  await wrapper.setData({ utmFormsEnabled: true });
  await nextTick();
  await wrapper.findComponent({ name: 'ApolloButton' }).trigger('click');
  await flushPromises();

  expect(authAxios.put).toHaveBeenCalledWith(
    'accounts/1234/add-on-configuration',
    {
      add_on_configuration: {
        enable_utm_form_fields: true,
        enable_utm_for_child_accounts: false,
      },
    }
  );
  expect(wrapper.vm.$message).toHaveBeenCalledWith({
    type: 'success',
    message: { message: 'Settings saved' },
  });

  resetIntegrationsAuthAxiosMocks();
});
