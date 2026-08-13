import { mount } from '@vue/test-utils';
import CorporateScheduledEmail from '@/components/ScheduledItems/CorporateScheduledEmail.vue';
import authAxios from '@/api/AuthAxios';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
import EventBus from '@/event-bus';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
  setupIntegrationsAuthAxiosPut,
  setupIntegrationsAuthAxiosDelete,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  emailPerformance: jest.fn().mockResolvedValue({
    stats: { sent: 100, opened_unique: 50, clicked_unique: 25 },
  }),
}));
jest.mock('@/event-bus', () => ({
  __esModule: true,
  default: {
    $on: jest.fn(),
    $off: jest.fn(),
    $emit: jest.fn(),
  },
}));

describe('CorporateScheduledEmail.vue', () => {
  let mocksOpts;

  const mockLinkedChildren = {
    children: [
      {
        id: 1,
        name: 'Child Account 1',
        account_scheduled_email_id: 101,
        sent: false,
        editable: true,
        contact_lists: [
          { id: 1, name: 'List 1' },
          { id: 2, name: 'List 2' },
        ],
        selected_contact_lists: [{ id: 1, name: 'List 1' }],
      },
      {
        id: 2,
        name: 'Child Account 2',
        account_scheduled_email_id: 102,
        sent: true,
        scheduled_email_uuid: 'sent-uuid-123',
        contact_lists: [{ id: 3, name: 'List 3' }],
        selected_contact_lists: [{ id: 3, name: 'List 3' }],
      },
    ],
  };

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'scheduled-emails/123/linked-children': mockLinkedChildren,
    });
    setupIntegrationsAuthAxiosPost({
      'scheduled-emails/push-child': { message: 'Email pushed successfully' },
    });
    setupIntegrationsAuthAxiosPut({
      'scheduled-emails/update-account-scheduled-email/101': {
        message: 'Updated successfully',
      },
      'scheduled-emails/update-account-scheduled-email/102': {
        message: 'Updated successfully',
      },
    });
    setupIntegrationsAuthAxiosDelete({
      'scheduled-emails/update-account-scheduled-email/101': {
        message: 'Deleted successfully',
      },
    });
    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    jest.clearAllMocks();
  });

  const createWrapper = async (scheduledEmail = {}) => {
    const wrapper = mount(CorporateScheduledEmail, {
      ...mocksOpts,
      propsData: {
        scheduled_email: {
          id: 123,
          name: 'Test Email',
          email_id: 'email-456',
          email: {
            subject: 'Test Subject',
          },
          ...scheduledEmail,
        },
      },
    });

    await flushPromises();
    await nextTick();

    return wrapper;
  };

  it('renders the component correctly', async () => {
    const wrapper = await createWrapper();
    expect(wrapper.find('.card.corporate').exists()).toBe(true);
    expect(wrapper.text()).toContain(
      'Push this email to your children accounts'
    );
  });

  it('fetches linked children on mount via getScheduledEmailLinkedChildren', async () => {
    await createWrapper();

    expect(authAxios.get).toHaveBeenCalledWith(
      'scheduled-emails/123/linked-children'
    );
  });

  it('displays linked children in the table', async () => {
    const wrapper = await createWrapper();

    expect(wrapper.text()).toContain('Child Account 1');
    expect(wrapper.text()).toContain('Child Account 2');
  });

  it('calls updateAccountScheduledEmail when contact lists change', async () => {
    const wrapper = await createWrapper();

    const child = wrapper.vm.linked_children[0];
    child.selected_contact_lists = [
      { id: 1, name: 'List 1' },
      { id: 2, name: 'List 2' },
    ];

    await wrapper.vm.changeLists(child);
    await flushPromises();

    expect(authAxios.put).toHaveBeenCalledWith(
      'scheduled-emails/update-account-scheduled-email/101',
      { contact_list_ids: [1, 2] }
    );
  });

  it('calls updateAccountScheduledEmail when toggling editable', async () => {
    const wrapper = await createWrapper();

    const child = wrapper.vm.linked_children[0];
    child.editable = false;

    await wrapper.vm.toggleEditable(child);
    await flushPromises();

    expect(authAxios.put).toHaveBeenCalledWith(
      'scheduled-emails/update-account-scheduled-email/101',
      { editable: false }
    );

    expect(wrapper.vm.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Updated successfully',
    });
  });

  it('calls deleteAccountScheduledEmail when removing a child', async () => {
    global.confirm = jest.fn(() => true);

    const wrapper = await createWrapper();

    await wrapper.vm.removeChild(wrapper.vm.linked_children[0]);
    await flushPromises();

    expect(authAxios.delete).toHaveBeenCalledWith(
      'scheduled-emails/update-account-scheduled-email/101'
    );

    expect(wrapper.vm.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Deleted successfully',
    });
  });

  it('does not call deleteAccountScheduledEmail when user cancels removal', async () => {
    global.confirm = jest.fn(() => false);

    const wrapper = await createWrapper();

    await wrapper.vm.removeChild(wrapper.vm.linked_children[0]);
    await flushPromises();

    expect(authAxios.delete).not.toHaveBeenCalled();
  });

  it('calls pushToChild when push button is clicked', async () => {
    global.confirm = jest.fn(() => true);

    const wrapper = await createWrapper();

    const child = wrapper.vm.linked_children[0];
    await wrapper.vm.pushToChild(child);
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith(
      'scheduled-emails/push-child',
      {
        scheduled_email_id: 123,
        account_scheduled_email_id: 101,
      }
    );

    expect(wrapper.vm.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Email pushed successfully',
    });
  });

  it('does not call pushToChild when user cancels push', async () => {
    global.confirm = jest.fn(() => false);

    const wrapper = await createWrapper();

    await wrapper.vm.pushToChild(wrapper.vm.linked_children[0]);
    await flushPromises();

    expect(authAxios.post).not.toHaveBeenCalled();
  });

  it('disables push button when email has no subject', async () => {
    const wrapper = await createWrapper({
      email_id: 'email-456',
      email: { subject: '' },
    });

    const pushButtons = wrapper.findAll('.xpl-button--secondary');
    const pushButton = pushButtons.find((btn) => btn.text() === 'Push');

    expect(pushButton.element.disabled).toBe(true);
  });

  it('shows "Add an account" button when no linked children', async () => {
    setupIntegrationsAuthAxiosGet({
      'scheduled-emails/123/linked-children': { children: [] },
    });

    const wrapper = await createWrapper();

    expect(wrapper.text()).toContain('Add an account');
    expect(
      wrapper.text()).toContain('You currently have no children accounts selected'
    );
  });

  it('refetches linked children when EventBus emits subaccounts.modal_close', async () => {
    const wrapper = await createWrapper();

    // Clear previous calls
    jest.mocked(authAxios.get).mockClear();

    // Find the event handler that was registered
    const onCall = EventBus.$on.mock.calls.find(
      (call) => call[0] === 'subaccounts.modal_close'
    );
    expect(onCall).toBeDefined();

    // Trigger the event handler
    const handler = onCall[1];
    await handler();
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith(
      'scheduled-emails/123/linked-children'
    );
  });

  it('separates sent and not sent linked children', async () => {
    const wrapper = await createWrapper();

    expect(wrapper.vm.sentLinkedChildren).toHaveLength(1);
    expect(wrapper.vm.sentLinkedChildren[0].name).toBe('Child Account 2');

    expect(wrapper.vm.notSentLinkedChildren).toHaveLength(1);
    expect(wrapper.vm.notSentLinkedChildren[0].name).toBe('Child Account 1');
  });
});
