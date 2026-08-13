import * as api from '@/api';
import SMSChat from '@/components/Contacts/SMSChat.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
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

jest.mock('@/api', () => ({
  sendContactMessage: jest.fn().mockResolvedValue({ message: 'Success' }),
  getContactMessages: jest.fn().mockResolvedValue({
    conversation: [
      {
        to: '+14076012543',
        body: 'Failed message',
        failed_at: '2024-03-20T10:00:00Z',
        original_message_sid: 'MSG123',
        created_at: '2024-03-20T10:00:00Z',
        sent_user: null,
        campaign: null,
        delivered_at: null,
        from: undefined,
        uuid: 'msg-123',
      },
    ],
  }),
  excludeContact: jest.fn().mockResolvedValue({ message: 'Success' }),
}));

describe('SMSChat.vue', () => {
  let wrapper;
  let mocksOpts;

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
          stopKeywords: ['STOP', 'END', 'QUIT', 'CANCEL', 'UNSUBSCRIBE'],
          startKeywords: ['START'],
          specialKeywords: [
            'STOP',
            'END',
            'QUIT',
            'CANCEL',
            'UNSUBSCRIBE',
            'START',
          ],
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
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
    }
  });

  describe('Send message', () => {
    beforeEach(() => {
      wrapper = mountComponent();
    });

    it('should not send message if body is empty', async () => {
      wrapper.setData({ body: '' });
      await nextTick();

      const sendButton = wrapper.find('.xpl-button--primary');
      expect(sendButton.attributes('disabled')).toBeDefined();

      await wrapper.vm.sendMessage({ target: sendButton.element });
      expect(api.sendContactMessage).not.toHaveBeenCalled();
    });

    it('should send message successfully', async () => {
      wrapper.setData({ body: 'Test message' });
      await nextTick();

      const sendButton = wrapper.find('button.xpl-button--primary');
      expect(sendButton.attributes('disabled')).toBeFalsy();

      await wrapper.vm.sendMessage({ target: sendButton.element });

      expect(api.sendContactMessage).toHaveBeenCalledWith({
        contact_id: '12345',
        body: 'Test message',
      });
      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: 'Success',
      });
      expect(wrapper.vm.body).toBe('');
    });

    it('should handle error when sending message', async () => {
      const error = {
        response: {
          data: {
            message: 'Failed to send',
          },
        },
      };
      api.sendContactMessage.mockRejectedValueOnce(error);

      wrapper.setData({ body: 'Test message' });
      await nextTick();

      const sendButton = wrapper.find('button.xpl-button--primary');
      await wrapper.vm.sendMessage({ target: sendButton.element });
      await nextTick();

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'error',
        message: error,
      });
      expect(sendButton.element.disabled).toBe(false);
    });

    it('should show exclude option when duplicate error is returned', async () => {
      const error = {
        response: {
          data: {
            duplicate: true,
          },
        },
      };
      api.sendContactMessage.mockRejectedValueOnce(error);

      wrapper.setData({ body: 'Test message' });
      await nextTick();

      const sendButton = wrapper.find('button.xpl-button--primary');
      await wrapper.vm.sendMessage({ target: sendButton.element });
      await nextTick();

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'error',
        message: error,
      });
      expect(wrapper.vm.show_exclude).toBe(true);
      expect(sendButton.element.disabled).toBe(false);
    });
  });

  describe('Conversation refresh after send', () => {
    beforeEach(() => {
      wrapper = mountComponent();
    });

    it('does not show an error toast when the post-send refresh fails', async () => {
      // The send itself succeeds (SMS is delivered), but refreshing the thread
      // afterwards fails. The user must not see a server-error toast implying
      // the send failed. Regression guard for XPL-1466.
      api.getContactMessages.mockRejectedValueOnce({
        response: { data: { message: 'Server Error' } },
      });

      wrapper.setData({ body: 'Test message' });
      await nextTick();

      const sendButton = wrapper.find('button.xpl-button--primary');
      await wrapper.vm.sendMessage({ target: sendButton.element });
      await flushPromises();

      expect(api.sendContactMessage).toHaveBeenCalled();
      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: 'Success',
      });
      expect(mocksOpts.mocks.$message).not.toHaveBeenCalledWith(
        expect.objectContaining({ type: 'error' })
      );
      expect(wrapper.vm.body).toBe('');
    });

    it('resets the loading flag when a refresh fails so future refreshes are not blocked', async () => {
      api.getContactMessages.mockRejectedValueOnce({
        response: { data: { message: 'Server Error' } },
      });

      wrapper.vm.fetchConversation();
      await flushPromises();

      expect(wrapper.vm.loading).toBe(false);
    });

    it('still surfaces an error toast for a non-silent refresh failure', async () => {
      const error = { response: { data: { message: 'Server Error' } } };
      api.getContactMessages.mockRejectedValueOnce(error);

      wrapper.vm.fetchConversation();
      await flushPromises();

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'error',
        message: error,
      });
    });
  });

  describe('Resend failed message', () => {
    beforeEach(async () => {
      wrapper = mountComponent({
        data: {
          conversation: [
            {
              to: '+14076012543',
              body: 'Failed message',
              failed_at: '2024-03-20T10:00:00Z',
              original_message_sid: 'MSG123',
              created_at: '2024-03-20T10:00:00Z',
              sent_user: null,
              campaign: null,
              delivered_at: null,
              from: undefined,
              uuid: 'msg-123',
            },
          ],
        },
      });
      await nextTick();
    });

    it('should show resend icon for failed messages', () => {
      const messageElement = wrapper.find('.message');
      expect(messageElement.exists()).toBe(true);

      const messageFooter = messageElement.find('.message-footer');
      expect(messageFooter.exists()).toBe(true);

      const failedSpan = messageFooter.find('span[style*="color: red"]');
      expect(failedSpan.exists()).toBe(true);

      const resendIcon = findApolloIconByIcon(failedSpan, 'arrow-rotate-anticlockwise-1');
      expect(resendIcon).toBeDefined();
      expect(resendIcon.exists()).toBe(true);
      expect(resendIcon.props('icon')).toBe('arrow-rotate-anticlockwise-1');
    });

    it('should change icon to sync and add loading class when resending', async () => {
      wrapper.setData({
        resendingMessageId: 'MSG123',
      });
      await nextTick();

      const messageElement = wrapper.find('.message');
      const messageFooter = messageElement.find('.message-footer');
      const failedSpan = messageFooter.find('span[style*="color: red"]');
      expect(failedSpan.find('.bb-loader').exists()).toBe(true);
      const loadingIcon = findApolloIconByIcon(failedSpan, 'repeat-3');
      expect(loadingIcon).toBeDefined();
      expect(loadingIcon.props('icon')).toBe('repeat-3');
    });

    it('should clear resending state after message is sent', async () => {
      const failedMessage = wrapper.vm.conversation[0];

      // Trigger resend and wait for it to complete
      await wrapper.vm.resendMessage(failedMessage);
      await nextTick();
      // sendMessage does not return sendContactMessage's promise; flush microtasks
      // so the success handler runs (clears body) before assertions.
      await flushPromises();

      // Verify API call
      expect(api.sendContactMessage).toHaveBeenCalledWith({
        contact_id: '12345',
        body: 'Failed message',
        original_message_sid: 'MSG123',
        resend: true,
      });

      // After successful send, states should be cleared
      expect(wrapper.vm.body).toBe('');
      expect(wrapper.vm.resendData).toBeNull();
    });

    it('should prevent multiple simultaneous resends of the same message', async () => {
      wrapper.setData({
        resendingMessageId: 'MSG123',
      });
      await nextTick();

      const failedMessage = wrapper.vm.conversation[0];
      await wrapper.vm.resendMessage(failedMessage);
      await nextTick();

      expect(api.sendContactMessage).not.toHaveBeenCalled();
    });

    it('should show error message if resend fails', async () => {
      const error = {
        response: {
          data: {
            message: 'Failed to send',
          },
        },
      };
      api.sendContactMessage.mockRejectedValueOnce(error);

      const failedMessage = wrapper.vm.conversation[0];

      // Trigger resend and wait for it to complete
      await wrapper.vm.resendMessage(failedMessage);
      await nextTick();
      await flushPromises();

      // Verify error handling
      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'error',
        message: error,
      });
      expect(wrapper.vm.body).toBe('Failed message');
    });
  });
});
