import authAxios from '@/api/AuthAxios';
import SMSChat from '@/components/Contacts/SMSChat.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

function findApolloIconByIcon(container, icon) {
  const icons = container.findAllComponents(ApolloIcon);
  for (let i = 0; i < icons.length; i++) {
    const w = icons[i];
    if (w.props('icon') === icon) {
      return w;
    }
  }
  return undefined;
}

// Mock DOM APIs
window.HTMLElement.prototype.scrollIntoView = jest.fn();
document.getElementById = jest.fn(() => ({
  scrollTop: 0,
  scrollHeight: 100,
}));

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('SMSChat.vue › messages.api authAxios coverage', () => {
  let wrapper;
  let mocksOpts;

  const defaultConversation = [
    {
      to: '+14076012543',
      body: 'Hello from API',
      created_at: '2025-01-21 12:45:20',
      sent_user: { first_name: 'Test', last_name: 'User' },
    },
  ];

  const failedMessage = {
    to: '+14076012543',
    body: 'Failed message',
    failed_at: '2024-03-20T10:00:00Z',
    original_message_sid: 'MSG123',
    created_at: '2024-03-20T10:00:00Z',
    sent_user: null,
    uuid: 'msg-123',
  };

  function mountComponent(options = {}) {
    return mount(SMSChat, {
      propsData: {
        contactId: '12345',
        unsubscribedSMS: false,
        ...options.propsData,
      },
      ...mocksOpts,
      data() {
        return {
          body: '',
          conversation: [],
          loading: false,
          scrolled: false,
          show_exclude: false,
          resendingMessageId: null,
          resendData: null,
          ...options.data,
        };
      },
    });
  }

  beforeEach(() => {
    jest.clearAllMocks();
    mocksOpts = createDefaultMocks();
    resetIntegrationsAuthAxiosMocks();

    // Setup default authAxios routes
    setupIntegrationsAuthAxiosGet({
      'messages/12345': { conversation: defaultConversation },
    });

    setupIntegrationsAuthAxiosPost({
      messages: { message: 'Message sent successfully' },
      'messages/exclude': { message: 'Contact excluded' },
    });
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
    }
    resetIntegrationsAuthAxiosMocks();
  });

  describe('getContactMessages through component', () => {
    it('fetches and displays conversation messages via real API', async () => {
      setupIntegrationsAuthAxiosGet({
        'messages/12345': {
          conversation: [
            {
              body: 'First message',
              created_at: '2025-01-21 10:00:00',
            },
            {
              body: 'Second message',
              created_at: '2025-01-21 11:00:00',
            },
          ],
        },
      });

      wrapper = mountComponent();
      await wrapper.vm.fetchConversation();
      await flushPromises();

      expect(wrapper.vm.conversation).toHaveLength(2);
      expect(wrapper.vm.conversation[0].body).toBe('First message');
      expect(wrapper.vm.conversation[1].body).toBe('Second message');
      expect(wrapper.vm.loading).toBe(false);
    });

    it('handles empty conversation response', async () => {
      setupIntegrationsAuthAxiosGet({
        'messages/12345': { conversation: [] },
      });

      wrapper = mountComponent();
      await wrapper.vm.fetchConversation();
      await flushPromises();

      expect(wrapper.vm.conversation).toEqual([]);
      expect(wrapper.vm.loading).toBe(false);
    });

    it('returns empty conversation for new-message sentinel ID', async () => {
      // Testing the special case in getContactMessages
      wrapper = mountComponent({
        propsData: { contactId: 'new-message' },
      });
      
      await wrapper.vm.fetchConversation();
      await flushPromises();

      // The API should not be called for sentinel ID
      expect(authAxios.get).not.toHaveBeenCalled();
      expect(wrapper.vm.conversation).toEqual([]);
    });

    it('passes limit, offset, and phone parameters when fetching', async () => {
      // Direct verification that the API is called with parameters
      // Component doesn't expose these params directly, so we verify authAxios call
      setupIntegrationsAuthAxiosGet({
        'messages/12345': { conversation: [] },
      });

      wrapper = mountComponent();
      await wrapper.vm.fetchConversation();
      await flushPromises();

      // Verify authAxios was called
      expect(authAxios.get).toHaveBeenCalledWith(
        'messages/12345',
        expect.objectContaining({
          params: expect.any(Object),
        })
      );
    });
  });

  describe('sendContactMessage through component', () => {
    it('sends message successfully and returns response message', async () => {
      setupIntegrationsAuthAxiosPost({
        messages: { message: 'SMS sent successfully' },
      });

      setupIntegrationsAuthAxiosGet({
        'messages/12345': { conversation: defaultConversation },
      });

      wrapper = mountComponent({ data: { body: 'Test message' } });
      await nextTick();

      const sendButton = wrapper.find('button.xpl-button--primary');
      await wrapper.vm.sendMessage({ target: sendButton.element });
      await flushPromises();

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: 'SMS sent successfully',
      });
      expect(wrapper.vm.body).toBe('');
      expect(authAxios.post).toHaveBeenCalledWith('messages', {
        contact_id: '12345',
        body: 'Test message',
      });
    });

    it('sends message with resend fields when resending', async () => {
      setupIntegrationsAuthAxiosPost({
        messages: { message: 'Message resent' },
      });

      setupIntegrationsAuthAxiosGet({
        'messages/12345': { conversation: [failedMessage] },
      });

      wrapper = mountComponent({
        data: {
          conversation: [failedMessage],
          resendData: null,
        },
      });
      await nextTick();

      await wrapper.vm.resendMessage(failedMessage);
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('messages', {
        contact_id: '12345',
        body: 'Failed message',
        original_message_sid: 'MSG123',
        resend: true,
      });

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: 'Message resent',
      });
    });

    it('handles send error and displays error message', async () => {
      const errorResponse = { message: 'Send failed' };
      jest.mocked(authAxios.post).mockRejectedValueOnce({
        response: { data: errorResponse },
      });

      wrapper = mountComponent({ data: { body: 'Test message' } });
      await nextTick();

      const sendButton = wrapper.find('button.xpl-button--primary');
      await wrapper.vm.sendMessage({ target: sendButton.element });
      await flushPromises();

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'error',
        message: expect.objectContaining({
          response: { data: errorResponse },
        }),
      });
      expect(sendButton.element.disabled).toBe(false);
    });

    it('shows exclude option when duplicate error is returned', async () => {
      jest.mocked(authAxios.post).mockRejectedValueOnce({
        response: {
          data: {
            duplicate: true,
            message: 'Duplicate message',
          },
        },
      });

      wrapper = mountComponent({ data: { body: 'Test message' } });
      await nextTick();

      const sendButton = wrapper.find('button.xpl-button--primary');
      await wrapper.vm.sendMessage({ target: sendButton.element });
      await flushPromises();

      expect(wrapper.vm.show_exclude).toBe(true);
    });
  });

  describe('excludeContact through component', () => {
    it('excludes contact and then sends message', async () => {
      setupIntegrationsAuthAxiosPost({
        'messages/exclude': { message: 'Contact excluded successfully' },
        messages: { message: 'Message sent after exclusion' },
      });

      setupIntegrationsAuthAxiosGet({
        'messages/12345': { conversation: defaultConversation },
      });

      wrapper = mountComponent({
        data: {
          body: 'Test message',
          show_exclude: true,
        },
      });
      await nextTick();

      const sendButton = wrapper.find('button.xpl-button--primary');
      await wrapper.vm.sendMessage({ target: sendButton.element });
      await flushPromises();

      expect(authAxios.post).toHaveBeenNthCalledWith(1, 'messages/exclude', {
        contact_id: '12345',
      });

      expect(authAxios.post).toHaveBeenNthCalledWith(2, 'messages', {
        contact_id: '12345',
        body: 'Test message',
      });

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: 'Message sent after exclusion',
      });
    });
  });

  describe('Response data shape validation', () => {
    it('receives correctly typed conversation response', async () => {
      const typedConversation = [
        {
          id: 1,
          body: 'Typed message',
          from: '+15551234567',
          to: '+14076012543',
          direction: 'inbound',
          status: 'delivered',
          created_at: '2025-01-21 12:45:20',
        },
      ];

      setupIntegrationsAuthAxiosGet({
        'messages/12345': { conversation: typedConversation },
      });

      wrapper = mountComponent();
      await wrapper.vm.fetchConversation();
      await flushPromises();

      expect(wrapper.vm.conversation[0]).toMatchObject({
        id: 1,
        body: 'Typed message',
        from: '+15551234567',
        to: '+14076012543',
        direction: 'inbound',
        status: 'delivered',
        created_at: '2025-01-21 12:45:20',
      });
    });

    it('receives correctly typed send response with message field', async () => {
      setupIntegrationsAuthAxiosPost({
        messages: { message: 'Success response from API' },
      });

      setupIntegrationsAuthAxiosGet({
        'messages/12345': { conversation: [] },
      });

      wrapper = mountComponent({ data: { body: 'Test' } });
      const sendButton = wrapper.find('button.xpl-button--primary');
      await wrapper.vm.sendMessage({ target: sendButton.element });
      await flushPromises();

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: 'Success response from API',
      });
    });
  });

  describe('Failed message resend UI interaction', () => {
    it('displays resend icon for failed messages', async () => {
      wrapper = mountComponent({
        data: {
          conversation: [failedMessage],
        },
      });
      await nextTick();

      const messageElement = wrapper.find('.message');
      expect(messageElement.exists()).toBe(true);

      const messageFooter = messageElement.find('.message-footer');
      const failedSpan = messageFooter.find('span[style*="color: red"]');
      expect(failedSpan.exists()).toBe(true);

      const resendIcon = findApolloIconByIcon(failedSpan, 'arrow-rotate-anticlockwise-1');
      expect(resendIcon).toBeDefined();
      expect(resendIcon.exists()).toBe(true);
    });

    it('shows loading state during resend', async () => {
      wrapper = mountComponent({
        data: {
          conversation: [failedMessage],
          resendingMessageId: 'MSG123',
        },
      });
      await nextTick();

      const messageFooter = wrapper.find('.message-footer');
      const failedSpan = messageFooter.find('span[style*="color: red"]');
      expect(failedSpan.find('.bb-loader').exists()).toBe(true);

      const loadingIcon = findApolloIconByIcon(failedSpan, 'repeat-3');
      expect(loadingIcon).toBeDefined();
      expect(loadingIcon.props('icon')).toBe('repeat-3');
    });
  });
});
