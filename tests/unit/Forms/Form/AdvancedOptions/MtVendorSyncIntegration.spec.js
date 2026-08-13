import MtVendorSyncIntegration from '@/components/Forms/Form/AdvancedOptions/MtVendorSyncIntegration.vue';
import ApolloChoicelist from '@/components/lib/ApolloChoicelist.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import ApolloRadioGroup from '@/components/lib/ApolloRadioGroup.vue';
import { mount } from '@vue/test-utils';
import forms from 'tests/mock-data/forms';
import store from '@/store';
import * as api from '@/api';
import flushPromises from 'flush-promises';
import { Forms } from 'tests/mock-data/forms';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  vendorIntegration: {
    get: jest.fn().mockReturnValue(Promise.resolve([])),
    create: jest.fn().mockReturnValue(Promise.resolve()),
    delete: jest.fn().mockReturnValue(Promise.resolve()),
    getAvailableIntegrations: jest.fn().mockReturnValue(
      Promise.resolve([
        {
          id: 1,
          vendor: 'MARIANATEK',
          task: 'CREATE_USER',
          sync: true,
          url: 'https://api.dev.xplorcs.com/forms-v2/one-click/mt-create-user',
          created_at: '2024-08-20T09:18:22.148Z',
          updated_at: '2024-08-20T09:18:22.148Z',
          deleted_at: null,
        },
      ])
    ),
  },
  updateForm: jest.fn().mockReturnValue(Promise.resolve()),
}));

describe('MtVendorSyncIntegration.vue', () => {
  jest.spyOn(store, 'state', 'get').mockReturnValue({
    user: {
      current_account: {
        active_vendors: ['marianatek'],
        metadata: JSON.stringify({
          marianatek: {
            site: 'brandbot.dev',
          },
        }),
        merge_tags: [
          {
            id: 91167,
            identifier: 'class_schedule_url',
            value: 'http://www.google.com',
            label: 'Schedule your class',
            franchise: 0,
            label_is_locked: 0,
            created_at: '2024-10-23 10:15:21',
            updated_at: '2024-10-23 10:15:21',
          },
        ],
      },
    },
  });

  const propsData = {
    form: forms.hq,
  };

  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
    setupIntegrationsAuthAxiosGet({
      'accounts/marianatek/linked-locations': {
        locations: [
          {
            name: 'pig pilates',
            id: 4237,
          },
          {
            name: 'chicken yoga',
            id: 666,
          },
        ],
      },
      'accounts/marianatek/credits': {
        credits: [
          {
            title: 'freefree',
            id: 12345,
          },
        ],
      },
      'accounts/marianatek/free-child-credits': {
        credits: [
          {
            title: 'freefree',
            id: 12345,
          },
        ],
      },
      'accounts/franchise/data-types': {
        parent_data: [
          {
            id: '185',
            name: 'Testing FC Update',
            required: 'false',
          },
        ],
      },
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
    resetIntegrationsAuthAxiosMocks();
  });

  const renderComponent = (propsData) =>
    mount(MtVendorSyncIntegration, {
      ...mocksOpts,
      propsData,
    });

  it('Renders properly from default state', async () => {
    const wrapper = renderComponent(propsData);
    expect(wrapper.exists()).toBeTruthy();
  });

  it('Renders properly with user inputs, auto account creation, marianatek', async () => {
    const wrapper = renderComponent(propsData);
    expect(
      wrapper.find('[data-test-auto-account-creation-header]').text()
    ).toBe('MarianaTek Integration');
    // check active defaults to false and set account creation to active
    const vendorSyncToggle = wrapper.findAllComponents(ApolloChoicelist)[0];
    vendorSyncToggle.vm.$emit('update:modelValue', true);
    vendorSyncToggle.vm.$emit('input', true);
    await nextTick();
    expect(wrapper.find('[data-test-home-location-alert]').exists()).toBe(true);
  });

  it('Credit selection functionality works as expected', async () => {
    const wrapper = renderComponent(propsData);
    // Enable vendor sync via ApolloChoicelist
    const vendorSyncToggle = wrapper.findAllComponents(ApolloChoicelist)[0];
    vendorSyncToggle.vm.$emit('update:modelValue', true);
    vendorSyncToggle.vm.$emit('input', true);
    await nextTick();

    // Add free credits radio should be shown when auto acc creation is on
    // Enable free credit via ApolloChoicelist
    const freeCreditToggle = wrapper.findAllComponents(ApolloChoicelist)[1];
    freeCreditToggle.vm.$emit('update:modelValue', true);
    freeCreditToggle.vm.$emit('input', true);
    await nextTick();
    await flushPromises();

    // turning on credit selection should show us a dropdown for choosing credits
    const creditSelection = wrapper.find('[data-test-mt-credit-options]');
    expect(creditSelection.exists()).toBeTruthy();

    // select free credits from the credit dropdown
    const creditOptionsDropdown = creditSelection.findComponent({
      name: 'ApolloSelect',
    });

    // Emit update:modelValue (Vue 3) to select the first credit option, freefree, with id: 12345
    creditOptionsDropdown.vm.$emit('update:modelValue', 12345);
    creditOptionsDropdown.vm.$emit('input', 12345);

    // Finally we save the integration
    const saveButton = wrapper.find('[data-test-auto-account-creation-save]');
    await saveButton.trigger('click');

    // saving should call the vendorIntegration.create API
    expect(api.vendorIntegration.create).toHaveBeenCalled();
    // calls is an array or args, and args is an array of, well, params
    const [[payload]] = api.vendorIntegration.create.mock.calls;

    // Check whether the selected credit id is being passed to the integration API
    expect(payload.attributes.credit_id).toEqual(12345);

    // Name of the selected credit is being sent to the integration API
    expect(payload.attributes.credit_name).toEqual('freefree');

    // Since we did not select home location, it should pick the first one as default from the available ones.
    // in this case, 'pig pilates' with id 4237
    expect(payload.attributes.home_location).toEqual(4237);
  });

  it('Vendor integration toggle is disabled when the form is locked', async () => {
    const formWithReadOnly = { ...propsData.form, access: 'READ_ONLY' };
    const wrapper = renderComponent({ form: formWithReadOnly });
    const vendorSyncToggle = wrapper.findAllComponents(ApolloChoicelist)[0];
    expect(vendorSyncToggle.props('disabled')).toBe(true);
  });

  describe('FormAdvancedOneClick.vue', () => {
    let propsData;

    beforeEach(() => {
      propsData = {
        form: Forms.mt_one_click,
      };
    });

    it('Renders properly from default state', async () => {
      propsData.form.redirect = {
        ...propsData.form.redirect,
        active: true,
      };
      const wrapper = renderComponent(propsData);
      expect(wrapper).toBeTruthy();
      expect(wrapper.find('[data-test-hq-dropdwon]').exists()).toBe(false);
    });

    it('Renders the mt vendor integration component by default', async () => {
      const wrapper = renderComponent(propsData);
      await flushPromises();
      expect(wrapper.findComponent(MtVendorSyncIntegration).exists()).toBe(
        true
      );
    });
  });

  describe('Archived Form Behavior', () => {
    const renderComponent = (propsData) =>
      mount(MtVendorSyncIntegration, {
        ...mocksOpts,
        propsData,
      });

    it('disables free credit toggle when form is archived', async () => {
      const archivedForm = {
        ...forms.hq,
        deleted_at: '2024-11-22T09:09:11.680Z',
      };

      const wrapper = renderComponent({ form: archivedForm });
      await nextTick();

      const freeCreditToggle = wrapper.findAllComponents(ApolloChoicelist)[1];
      if (freeCreditToggle.exists()) {
        expect(freeCreditToggle.props().disabled).toBe(true);
      }
    });

    it('disables redirect radio buttons when form is archived', async () => {
      const archivedForm = {
        ...forms.hq,
        deleted_at: '2024-11-22T09:09:11.680Z',
      };

      const wrapper = renderComponent({ form: archivedForm });
      await nextTick();

      const redirectChoicelist = wrapper
        .findAllComponents(ApolloChoicelist)
        .find((c) => c.find('[data-test-redirect-radio]').exists());
      if (redirectChoicelist) {
        expect(redirectChoicelist.props('disabled')).toBe(true);
      } else {
        const redirectRadioGroup = wrapper.findComponent(ApolloRadioGroup);
        expect(redirectRadioGroup.exists()).toBe(true);
        expect(redirectRadioGroup.props('disabled')).toBe(true);
      }
    });
  });

  describe('Redirect Save Button Disabled State', () => {
    const renderComponent = (propsData) =>
      mount(MtVendorSyncIntegration, {
        ...mocksOpts,
        propsData,
      });

    afterEach(() => jest.clearAllMocks());

    it('enables redirect save button when redirect URL is provided', async () => {
      const testForm = {
        ...forms.hq,
        settings: {
          ...forms.hq.settings,
          sync: {
            vendor: 'marianatek',
            active: true,
          },
          redirect: {
            active: true,
            url: 'https://example.com',
          },
        },
      };

      const wrapper = renderComponent({ form: testForm });
      await flushPromises();
      await nextTick();

      const redirectSaveButton = wrapper
        .findAllComponents(ApolloButton)
        .find((c) => c.find('[data-test-redirect-save]').exists());
      expect(redirectSaveButton.props('disabled')).toBe(false);
    });

    it('enables redirect save button when redirect is not active', async () => {
      const testForm = {
        ...forms.hq,
        settings: {
          ...forms.hq.settings,
          sync: {
            vendor: 'marianatek',
            active: true,
          },
          redirect: {
            active: false,
            url: '',
          },
        },
      };

      const wrapper = renderComponent({ form: testForm });
      await flushPromises();
      await nextTick();

      const redirectSaveButton = wrapper
        .findAllComponents(ApolloButton)
        .find((c) => c.find('[data-test-redirect-save]').exists());
      expect(redirectSaveButton.props('disabled')).toBe(false);
    });
  });
});
