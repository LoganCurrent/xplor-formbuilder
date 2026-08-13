import { mount } from '@vue/test-utils';
import QuickSendModal from '@/components/ScheduledItems/QuickSendModal.vue';
import authAxios from '@/api/AuthAxios';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));
jest.mock('@/event-bus', () => ({
  __esModule: true,
  default: {
    $emit: jest.fn(),
  },
}));

describe('QuickSendModal.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'contacts/': {
        contacts: {
          data: [
            { id: 1, email: 'test1@example.com', fullname: 'Test User 1' },
            { id: 2, email: 'test2@example.com', fullname: 'Test User 2' },
          ],
        },
      },
    });
    setupIntegrationsAuthAxiosPost({
      'scheduled-emails/quick-send': { message: 'Email sent successfully' },
    });
    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('renders the modal correctly', () => {
    const wrapper = mount(QuickSendModal, {
      ...mocksOpts,
      propsData: {
        scheduledEmailId: 123,
      },
    });

    expect(wrapper.find('.modal').exists()).toBe(true);
    expect(wrapper.text()).toContain('Quick Send to one or more contacts');
  });

  it('send button is disabled when no contacts selected', async () => {
    const wrapper = mount(QuickSendModal, {
      ...mocksOpts,
      propsData: {
        scheduledEmailId: 123,
      },
    });

    await flushPromises();
    await nextTick();

    const sendButton = wrapper.find('.xpl-button--primary');
    expect(sendButton.element.disabled).toBe(true);
  });

  it('calls quickSendScheduledEmail when send button is clicked with selected contacts', async () => {
    const wrapper = mount(QuickSendModal, {
      ...mocksOpts,
      propsData: {
        scheduledEmailId: 123,
      },
    });

    await flushPromises();
    await nextTick();

    // Simulate selecting contacts
    await wrapper.setData({
      selected_contacts: [
        { id: 1, email: 'test1@example.com' },
        { id: 2, email: 'test2@example.com' },
      ],
    });
    await nextTick();

    const sendButton = wrapper.find('.xpl-button--primary');
    expect(sendButton.element.disabled).toBe(false);

    await sendButton.trigger('click');
    await flushPromises();

    // Verify quickSendScheduledEmail was called via authAxios
    expect(authAxios.post).toHaveBeenCalledWith(
      'scheduled-emails/quick-send',
      expect.objectContaining({
        contacts: [1, 2],
        scheduled_email_id: 123,
      })
    );

    // Verify success message
    expect(wrapper.vm.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Email sent successfully',
    });
  });
});
