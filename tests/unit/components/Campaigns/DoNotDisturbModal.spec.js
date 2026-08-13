import DoNotDisturbModal from '@/components/Campaigns/Campaign/DoNotDisturbModal.vue';
import authAxios from '@/api/AuthAxios';
import { mount } from '@vue/test-utils';
import EventBus from '@/event-bus';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

const selectedContact = {
  id: 123,
  uuid: '4028fac2-9b8b-4e23-bb69-09792223bf7c',
  first_name: 'Test',
  last_name: 'Testing',
  email: 'test@xplortechnologies.com',
  selected: true,
  unsubscribed_sms_at: null,
  unsubscribed_at: null,
  enrolled_at: '2025-04-03 10:21:20',
};

const campaign = {
  id: 88234,
  uuid: 'bb6bafe7-f37d-40fc-9c06-fcafc08efd3a',
  name: 'test campaign',
  account_id: 3495,
};

describe('DoNotDisturbModal.vue', () => {
  let wrapper;
  let mocksOpts;

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosPut({
      '/contacts/do-not-disturb/update': {},
    });
    mocksOpts = createDefaultMocks();
    wrapper = mount(DoNotDisturbModal, {
      ...mocksOpts,
      props: {
        campaign,
        selectedContacts: [selectedContact],
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('renders Do not disturb modal with correct title and description', () => {
    const wrapper = mount(DoNotDisturbModal, {
      ...createDefaultMocks({ getters: { featureFlags: {} } }),
    });

    expect(wrapper.find('[data-test-do-not-disturb-modal]').exists()).toBe(
      true
    );

    expect(wrapper.text()).toContain('Do Not Disturb Confirmation');

    const descriptionText = wrapper.text().replace(/\s+/g, ' ').trim();
    expect(descriptionText).toContain(
      'Do Not Disturb Confirmation End Date Optional Note Optional Cancel Mute'
    );
  });

  it('closes modal when cancel button is clicked', async () => {
    const mockEmit = jest.spyOn(EventBus, '$emit');

    const cancelButton = wrapper.find(
      '[data-test-do-not-disturb-cancel-button]'
    );
    expect(cancelButton.exists()).toBe(true);

    await cancelButton.trigger('click');
    await nextTick();

    expect(mockEmit).toHaveBeenCalledWith('do_not_disturb_modal.close');
  });

  it('renders Do not disturb modal with CTA buttons', async () => {
    const mockEmit = jest.spyOn(EventBus, '$emit');

    const cancelButton = wrapper.find(
      '[data-test-do-not-disturb-cancel-button]'
    );
    expect(cancelButton.text()).toBe('Cancel');

    await cancelButton.trigger('click');
    expect(mockEmit).toHaveBeenCalledWith('do_not_disturb_modal.close');

    const continueButton = wrapper.find(
      '[data-test-do-not-disturb-continue-button]'
    );
    expect(continueButton.text()).toBe('Mute');

    wrapper.vm.handleDoNotDisturb();
    expect(wrapper.vm.loading).toBe(true);
  });

  it('mutes contacts via authAxios when user clicks Mute', async () => {
    const continueButton = wrapper.find(
      '[data-test-do-not-disturb-continue-button]'
    );

    wrapper.vm.loading = false;
    expect(continueButton.attributes('disabled')).not.toBe('true');

    await continueButton.trigger('click');
    await nextTick();

    expect(authAxios.put).toHaveBeenCalledWith(
      '/contacts/do-not-disturb/update',
      {
        campaign_id: 88234,
        contact_ids: [
          expect.objectContaining({
            id: 123,
            uuid: '4028fac2-9b8b-4e23-bb69-09792223bf7c',
            first_name: 'Test',
          }),
        ],
        do_not_disturb: true,
        note: null,
        dnd_until: null,
      }
    );

    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Contacts(s) updated successfully',
    });

    expect(wrapper.vm.loading).toBe(false);
  });
});

describe('DoNotDisturbModal.vue - V2 Enabled', () => {
  let wrapper;
  let mocksOpts;

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosPut({
      '/contacts/do-not-disturb/update': {},
    });
    mocksOpts = createDefaultMocks();

    wrapper = mount(DoNotDisturbModal, {
      ...mocksOpts,
      props: {
        campaign: {
          id: 88234,
          account_id: 3495,
        },
        selectedContacts: [
          {
            id: 123,
            uuid: 'uuid',
            first_name: 'Test',
          },
        ],
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('renders V2 modal with correct structure', () => {
    expect(wrapper.find('[data-test-do-not-disturb-modal]').exists()).toBe(
      true
    );

    expect(wrapper.find('.modal-title').text()).toBe(
      'Do Not Disturb Confirmation'
    );

    expect(wrapper.find('.modal-body').exists()).toBe(true);
  });

  it('renders optional date and note inputs', async () => {
    const dateInput = wrapper.find('.date-input');
    expect(dateInput.exists()).toBe(true);
    await nextTick();
    const noteInput = wrapper.find('.modal-body xpl-input');
    expect(noteInput.exists()).toBe(true);
  });

  it('button shows "Mute" and is enabled by default in V2', () => {
    const continueButton = wrapper.find(
      '[data-test-do-not-disturb-continue-button]'
    );
    expect(continueButton.text()).toBe('Mute');
    expect(continueButton.attributes('disabled')).not.toBe('true');
  });

  it('submits mute request with null note/date by default', async () => {
    const continueButton = wrapper.find(
      '[data-test-do-not-disturb-continue-button]'
    );
    await continueButton.trigger('click');

    expect(authAxios.put).toHaveBeenCalledWith(
      '/contacts/do-not-disturb/update',
      {
        campaign_id: 88234,
        contact_ids: [
          {
            id: 123,
            uuid: 'uuid',
            first_name: 'Test',
          },
        ],
        do_not_disturb: true,
        note: null,
        dnd_until: null,
      }
    );
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Contacts(s) updated successfully',
    });
  });

  it('submits mute request with custom note and end date', async () => {
    jest.mocked(authAxios.put).mockClear();

    wrapper.vm.note = 'Temporary mute';
    wrapper.vm.dnd_until = '2025-06-10';

    await nextTick();

    const continueButton = wrapper.find(
      '[data-test-do-not-disturb-continue-button]'
    );
    await continueButton.trigger('click');

    expect(authAxios.put).toHaveBeenCalledWith(
      '/contacts/do-not-disturb/update',
      {
        campaign_id: 88234,
        contact_ids: [
          {
            first_name: 'Test',
            id: 123,
            uuid: 'uuid',
          },
        ],
        do_not_disturb: true,
        note: 'Temporary mute',
        dnd_until: '2025-06-10',
      }
    );
  });

  it('disables Mute button when note exceeds 200 characters', async () => {
    const longNote = 'a'.repeat(201);

    wrapper.vm.note = longNote;

    await nextTick();

    const continueButton = wrapper.find(
      '[data-test-do-not-disturb-continue-button]'
    );
    expect(continueButton.attributes('disabled')).toBe('true');
  });

  it('enables Mute button when note is 200 characters or less', async () => {
    const validNote = 'a'.repeat(200);

    wrapper.vm.note = validNote;

    await nextTick();

    const continueButton = wrapper.find(
      '[data-test-do-not-disturb-continue-button]'
    );
    expect(continueButton.attributes('disabled')).not.toBe('true');
  });

  it('sets minDate to tomorrow in YYYY-MM-DD format', () => {
    const wrapper = mount(DoNotDisturbModal, {
      ...mocksOpts,
      props: {
        campaign: { id: 1 },
        selectedContacts: [],
      },
    });
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const yyyy = tomorrow.getFullYear();
    const mm = String(tomorrow.getMonth() + 1).padStart(2, '0');
    const dd = String(tomorrow.getDate()).padStart(2, '0');
    const expected = `${yyyy}-${mm}-${dd}`;
    expect(wrapper.vm.minDate).toBe(expected);
  });
});
