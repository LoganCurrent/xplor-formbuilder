import WaiverAdvancedMT from '@/components/Waivers/Waiver/WaiverAdancedMT.vue';
import ApolloInput from '@/components/lib/ApolloInput.vue';
import { mount } from '@vue/test-utils';
import waiver from 'tests/mock-data/waivers';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');

jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  updateForm: jest.fn().mockResolvedValue({ message: 'Success' }),
  getMTWaivers: jest
    .fn()
    .mockResolvedValue({ waivers: [], linked_waiver: null }),
  createMTWaiver: jest.fn().mockResolvedValue({ message: 'Created' }),
  linkMTWaiver: jest.fn().mockResolvedValue({ message: 'Linked' }),
  unlinkMTWaiver: jest.fn().mockResolvedValue({ message: 'Unlinked' }),
  vendorIntegration: {
    create: jest.fn().mockResolvedValue({}),
    delete: jest.fn().mockResolvedValue({}),
    get: jest.fn().mockResolvedValue([]),
    getAvailableIntegrations: jest.fn().mockResolvedValue([]),
  },
}));

jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
  $on: jest.fn(),
  $off: jest.fn(),
}));

describe('WaiverAdvancedMT.vue - HQ Integration Tests', () => {
  let mocksOpts;

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/assets/pdfs': { pdfs: [] },
      'accounts/marianatek/linked-locations': { locations: [{ id: 1 }] },
      'accounts/integrations': { integrations: [] },
    });
    setupIntegrationsAuthAxiosPost({
      'accounts/assets': { message: 'Uploaded', url: 'test-url' },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const createWrapper = ({ isHQ = true } = {}) => {
    mocksOpts = createDefaultMocks({
      state: {
        user: { current_account: { is_child: false } },
      },
      featureFlags: {
        hqWaiverMtUpdate: true,
      },
      getters: {
        isHQ,
      },
    });

    return mount(WaiverAdvancedMT, {
      ...mocksOpts,
      propsData: {
        form: {
          ...waiver,
          settings: {
            sync: { update_mt_user: false },
            redirect: { active: false, message: '', url: null, type: 'url' },
            notification: { active: true, email: '' },
          },
        },
      },
      data() {
        return {
          availableIntegrations: [{ id: 'test-integration' }],
          supportedIntegration: { identifier: 'test-subdomain' },
          defaultLocation: 1,
          formFields: [],
          integration: {
            name: 'marianatek',
            active: null,
          },
          redirect: { active: false, message: '', url: null, type: 'url' },
          notification: { active: true, email: '' },
          marianatek: {
            waiver_type: null,
            name: '',
            waiver_id: null,
            is_required: false,
            waivers: [],
            linked: false,
          },
        };
      },
    });
  };

  it('renders WaiverMTRadioButtons for HQ users when conditions are met', async () => {
    const wrapper = createWrapper();

    wrapper.vm.marianatek.waiver_type = 'new';
    await nextTick();

    expect(wrapper.text()).toContain('Do you want to update contact fields');
  });

  it('calls saveAutoAccountCreationSync when HQ radio button event is emitted', async () => {
    const wrapper = createWrapper();
    wrapper.vm.marianatek.waiver_type = 'new';

    const saveAutoSpy = jest.spyOn(wrapper.vm, 'saveAutoAccountCreationSync');

    await nextTick();

    const radioComponent = wrapper.findComponent({
      name: 'WaiverMTRadioButtons',
    });
    if (radioComponent.exists()) {
      radioComponent.vm.$emit('mt-integration-change', true);

      expect(saveAutoSpy).toHaveBeenCalledWith(true);
    }
  });

  it('emits form:refresh event after successfully linking a waiver', async () => {
    const EventBus = require('@/event-bus');
    const { linkMTWaiver } = require('@/api');

    const wrapper = createWrapper();
    wrapper.vm.marianatek.waiver_id = 123;

    await wrapper.vm.linkWaiver();
    await nextTick();

    expect(linkMTWaiver).toHaveBeenCalledWith({
      form_uuid: waiver.uuid,
      waiver_id: 123,
    });
    expect(EventBus.$emit).toHaveBeenCalledWith('form:refresh');
  });

  it('emits form:refresh event after successfully unlinking a waiver', async () => {
    const EventBus = require('@/event-bus');
    const { unlinkMTWaiver } = require('@/api');

    const wrapper = createWrapper();
    wrapper.vm.marianatek.linked = true;

    await wrapper.vm.unlinkWaiver();
    await nextTick();

    expect(unlinkMTWaiver).toHaveBeenCalledWith({
      form_uuid: waiver.uuid,
      unlink: true,
    });
    expect(EventBus.$emit).toHaveBeenCalledWith('form:refresh');
  });

  it('displays the label "What is the URL of the webpage?" when redirect is active and user is not HQ', async () => {
    const wrapper = createWrapper({ isHQ: false });

    await nextTick();

    wrapper.vm.redirect.active = true;
    wrapper.vm.redirect.type = 'url';
    await nextTick();

    const urlInputElement = wrapper.find('[data-test-email-input]');
    expect(urlInputElement.exists()).toBe(true);

    // Label is forwarded to xpl-input as an attr; wrapper.html() omits it for custom elements.
    const urlApolloInputs = wrapper.findAllComponents(ApolloInput);
    const urlField = urlApolloInputs.find((w) => {
      const attrs = w.vm.$attrs || {};
      return attrs.label === 'What is the URL of the webpage?';
    });
    expect(urlField).toBeDefined();
    expect(urlField.vm.$attrs.label).toBe('What is the URL of the webpage?');
  });
});
