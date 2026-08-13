import { mount } from '@vue/test-utils';
import TestEmail from '@/components/ScheduledItems/TestEmail.vue';
import EventBus from '@/event-bus';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import authAxios from '@/api/AuthAxios';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('TestEmail.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
    resetIntegrationsAuthAxiosMocks();
    jest.spyOn(EventBus, '$emit');
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  const createWrapper = (props = {}) => {
    return mount(TestEmail, {
      ...mocksOpts,
      propsData: {
        emailId: 'test-email-123',
        ...props,
      },
    });
  };

  describe('sendTestEmail API coverage', () => {
    it('sends test email successfully and closes modal', async () => {
      setupIntegrationsAuthAxiosPost({
        'emails/test-email-123/test': {
          message: 'Test email sent successfully',
          success: true,
        },
      });

      const wrapper = createWrapper();
      await wrapper.setData({ emails: 'test1@example.com, test2@example.com' });

      const sendButton = wrapper.find('button.xpl-button--primary');
      await sendButton.trigger('click');
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith(
        'emails/test-email-123/test',
        { emails: 'test1@example.com, test2@example.com' }
      );

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: 'Test email sent successfully',
      });

      expect(EventBus.$emit).toHaveBeenCalledWith(
        'scheduled_email.test_email.close'
      );
    });

    it('handles numeric email IDs', async () => {
      setupIntegrationsAuthAxiosPost({
        'emails/456/test': {
          message: 'Sent',
          success: true,
        },
      });

      const wrapper = createWrapper({ emailId: 456 });
      await wrapper.setData({ emails: 'recipient@test.com' });

      const sendButton = wrapper.find('button.xpl-button--primary');
      await sendButton.trigger('click');
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('emails/456/test', {
        emails: 'recipient@test.com',
      });
    });

    it('handles error when sending test email', async () => {
      jest.mocked(authAxios.post).mockRejectedValueOnce('API Error');

      const wrapper = createWrapper();
      await wrapper.setData({ emails: 'test@example.com' });

      const sendButton = wrapper.find('button.xpl-button--primary');
      await sendButton.trigger('click');
      await flushPromises();

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'error',
        message: 'API Error',
      });

      expect(EventBus.$emit).not.toHaveBeenCalled();
    });

    it('does not send when emails field is empty', async () => {
      const wrapper = createWrapper();

      const sendButton = wrapper.find('button.xpl-button--primary');
      await sendButton.trigger('click');
      await flushPromises();

      expect(authAxios.post).not.toHaveBeenCalled();
    });

    it('disables send button when emails field is empty', () => {
      const wrapper = createWrapper();
      const sendButton = wrapper.find('button.xpl-button--primary');

      expect(sendButton.element.disabled).toBe(true);
    });

    it('enables send button when emails field has value', async () => {
      const wrapper = createWrapper();
      await wrapper.setData({ emails: 'test@example.com' });

      const sendButton = wrapper.find('button.xpl-button--primary');
      expect(sendButton.element.disabled).toBe(false);
    });
  });

  describe('modal behavior', () => {
    it('closes modal when close button is clicked', async () => {
      const wrapper = createWrapper();
      const closeButton = wrapper.find('.btn-close-wrapper');

      await closeButton.trigger('click');

      expect(EventBus.$emit).toHaveBeenCalledWith(
        'scheduled_email.test_email.close'
      );
    });
  });
});
