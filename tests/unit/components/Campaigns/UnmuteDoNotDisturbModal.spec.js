import UnmuteDoNotDisturbModal from '@/components/Campaigns/Campaign/UnmuteDoNotDisturbModal.vue';
import authAxios from '@/api/AuthAxios';
import { mount } from '@vue/test-utils';
import EventBus from '@/event-bus';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('UnmuteDoNotDisturbModal.vue', () => {
  let wrapper;
  let mocksOpts;

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosPut({
      '/contacts/do-not-disturb/update': {},
    });
    mocksOpts = createDefaultMocks();

    wrapper = mount(UnmuteDoNotDisturbModal, {
      ...mocksOpts,
      propsData: {
        campaign: {
          id: 88234,
          uuid: 'bb6bafe7-f37d-40fc-9c06-fcafc08efd3a',
          name: 'test campaign',
          account_id: 3495,
          no_entry_rule: 0,
          no_exit_rule: 1,
          metadata: {
            contacts_expire: false,
            contacts_expire_days: null,
          },
          paused_at: null,
          turned_on_at: '2023-05-24 20:56:10',
          created_at: '2023-05-24 20:12:06',
          updated_at: '2023-05-24 20:56:10',
          is_archived: 0,
          rule_id: 1156740,
          goals: [],
          total_goal: 6,
          skipped: 8,
        },
        selectedContacts: [123],
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('renders unmute contact in DND mode modal with correct title and description', () => {
    const wrapper = mount(UnmuteDoNotDisturbModal, {
      ...mocksOpts,
    });

    expect(
      wrapper.find('[data-test-unmute-do-not-disturb-modal]').exists()
    ).toBe(true);

    expect(wrapper.text()).toContain('Unmute Do Not Disturb Confirmation');

    const descriptionText = wrapper.text().replace(/\s+/g, ' ').trim();
    expect(descriptionText).toContain(
      'Once contact is unmuted, messages and actions in the automation will resume.'
    );
  });

  it('renders unmute contact in DND mode modal with correct buttons', async () => {
    expect(
      wrapper.find('[data-test-unmute-do-not-disturb-modal]').exists()
    ).toBe(true);

    expect(
      wrapper.find('[data-test-unmute-do-not-disturb-modal-button]').exists()
    ).toBe(true);

    const buttonText = wrapper.text().replace(/\s+/g, ' ').trim();
    expect(buttonText).toContain('Cancel');
    expect(buttonText).toContain('Unmute');
  });

  it('closes modal when cancel button is clicked', async () => {
    const mockEmit = jest.spyOn(EventBus, '$emit');

    const cancelButton = wrapper.find(
      '[data-test-unmute-do-not-disturb-cancel-button]'
    );
    expect(cancelButton.exists()).toBe(true);

    await cancelButton.trigger('click');
    await nextTick();

    expect(mockEmit).toHaveBeenCalledWith('unmute_do_not_disturb_modal.close');
  });

  it('renders unmute contact in DND mode modal with unmute and cancel buttons', async () => {
    const mockEmit = jest.spyOn(EventBus, '$emit');

    expect(
      wrapper.find('[data-test-unmute-do-not-disturb-modal-button]').exists()
    ).toBe(true);

    expect(
      wrapper.find('[data-test-unmute-do-not-disturb-cancel-button]').exists()
    ).toBe(true);

    const cancelButton = wrapper.find(
      '[data-test-unmute-do-not-disturb-cancel-button]'
    );
    await cancelButton.trigger('click');
    expect(mockEmit).toHaveBeenCalledWith('unmute_do_not_disturb_modal.close');

    wrapper.vm.handleUnmuteDND();
    expect(wrapper.vm.loading).toBe(true);
  });

  it('unmutes contacts via authAxios when user confirms unmute', async () => {
    expect(wrapper.vm.loading).toBe(false);

    await wrapper.vm.handleUnmuteDND();
    await flushPromises();

    expect(authAxios.put).toHaveBeenCalledWith(
      '/contacts/do-not-disturb/update',
      {
        campaign_id: 88234,
        contact_ids: [123],
        do_not_disturb: false,
      }
    );

    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Contacts(s) are unmuted from DND mode',
    });

    expect(wrapper.vm.loading).toBe(false);
  });

  it('emits modalClosed event when modal is closed', async () => {
    const mockEmit = jest.spyOn(EventBus, '$emit');

    await wrapper.vm.closeModal();

    expect(mockEmit).toHaveBeenCalledWith('unmute_do_not_disturb_modal.close');
  });
});
