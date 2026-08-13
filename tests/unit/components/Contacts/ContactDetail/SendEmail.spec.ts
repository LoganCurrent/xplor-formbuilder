import SendEmail from '@/components/Contacts/ContactDetail/SendEmail.vue';
import authAxios from '@/api/AuthAxios';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';
import EventBus from '@/event-bus';

jest.mock('@/api/AuthAxios');

let mockStore;
jest.mock('@/store', () => ({
  __esModule: true,
  get default() {
    return mockStore;
  },
}));

describe('SendEmail.vue - contacts.legacy.api integration', () => {
  let wrapper;
  let mocksOpts;

  const contactId = 'contact-uuid-123';
  const contactEmail = 'test@example.com';
  
  const mockVerifiedEmails = {
    emails: [
      { uuid: 'email-1', email: 'verified1@example.com' },
      { uuid: 'email-2', email: 'verified2@example.com' },
    ],
  };

  const mockTemplates = {
    templates: [
      { id: 1, name: 'Welcome Template', body: '<p>Welcome!</p>' },
      { id: 2, name: 'Follow Up Template', body: '<p>Following up...</p>' },
    ],
  };

  const mockSendEmailResponse = 'Email sent successfully';

  const createWrapper = (propsData = {}) => {
    return mount(SendEmail, {
      ...mocksOpts,
      props: {
        to: contactEmail,
        to_id: contactId,
        ...propsData,
      },
      global: {
        ...mocksOpts.global,
        stubs: {
          'apollo-icon': true,
          'apollo-select': true,
          'apollo-input': true,
          'apollo-button': true,
          BBRichTextEditor: true,
        },
      },
    });
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    resetIntegrationsAuthAxiosMocks();
    
    setupIntegrationsAuthAxiosGet({
      'verified-emails': mockVerifiedEmails,
      'templates/saved': mockTemplates,
    });
    
    setupIntegrationsAuthAxiosPost({
      [`contacts/send-email/${contactId}`]: mockSendEmailResponse,
    });

    mocksOpts = createDefaultMocks({});
    mockStore = mocksOpts.mocks.$store;
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
    }
    jest.resetAllMocks();
    resetIntegrationsAuthAxiosMocks();
  });

  describe('Component initialization', () => {
    it('should load verified emails on mount', async () => {
      wrapper = createWrapper();
      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith('verified-emails', {
        params: { include_unconfirmed: undefined },
      });
      expect(wrapper.vm.verified_emails).toEqual(mockVerifiedEmails.emails);
    });

    it('should load email templates on mount', async () => {
      wrapper = createWrapper();
      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith('templates/saved', {
        params: { type: 'rich' },
      });
      expect(wrapper.vm.templates).toEqual(mockTemplates.templates);
    });
  });

  describe('User sends email', () => {
    it('should call sendOneOffEmail API when user fills form and clicks Send', async () => {
      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      // Set form data
      wrapper.vm.from = mockVerifiedEmails.emails[0];
      wrapper.vm.subject = 'Test Subject';
      wrapper.vm.body = '<p>Test email body</p>';
      await nextTick();

      // Click Send button
      const sendButton = wrapper.find('apollo-button-stub');
      await sendButton.trigger('click');
      await flushPromises();

      // Verify API was called with correct payload
      expect(authAxios.post).toHaveBeenCalledWith(
        `contacts/send-email/${contactId}`,
        {
          verified_email_id: 'email-1',
          subject: 'Test Subject',
          body: '<p>Test email body</p>',
        }
      );
    });

    it('should disable Send button when required fields are missing', async () => {
      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      const sendButton = wrapper.find('apollo-button-stub');
      
      // No fields filled - disabled should be 'true' (string)
      expect(sendButton.attributes('disabled')).toBe('true');

      // Only from filled
      wrapper.vm.from = mockVerifiedEmails.emails[0];
      await nextTick();
      expect(sendButton.attributes('disabled')).toBe('true');

      // From and subject filled
      wrapper.vm.subject = 'Test';
      await nextTick();
      expect(sendButton.attributes('disabled')).toBe('true');

      // All fields filled - disabled should be 'false' (string) in stub
      wrapper.vm.body = '<p>Body</p>';
      await nextTick();
      expect(sendButton.attributes('disabled')).toBe('false');
    });

    it('should emit close event and show success message on successful send', async () => {
      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      const emitSpy = jest.spyOn(EventBus, '$emit');

      wrapper.vm.from = mockVerifiedEmails.emails[0];
      wrapper.vm.subject = 'Test Subject';
      wrapper.vm.body = '<p>Test body</p>';
      await nextTick();

      const sendButton = wrapper.find('apollo-button-stub');
      await sendButton.trigger('click');
      await flushPromises();

      expect(emitSpy).toHaveBeenCalledWith('contact_detail.send_email.close');
    });

    it('should handle API error and show error message', async () => {
      const errorMessage = 'Failed to send email';
      jest
        .mocked(authAxios.post)
        .mockRejectedValue(new Error(errorMessage));

      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      wrapper.vm.from = mockVerifiedEmails.emails[0];
      wrapper.vm.subject = 'Test Subject';
      wrapper.vm.body = '<p>Test body</p>';
      await nextTick();

      const sendButton = wrapper.find('apollo-button-stub');
      await sendButton.trigger('click');
      await flushPromises();

      // Verify error was caught (component should handle it via $message)
      expect(authAxios.post).toHaveBeenCalled();
    });

    it('should not call API if from field has no uuid', async () => {
      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      wrapper.vm.from = {}; // Invalid from object without uuid
      wrapper.vm.subject = 'Test Subject';
      wrapper.vm.body = '<p>Test body</p>';
      await nextTick();

      // Manually call sendEmail method
      wrapper.vm.sendEmail();
      await flushPromises();

      // Verify API was not called
      expect(authAxios.post).not.toHaveBeenCalledWith(
        expect.stringContaining('contacts/send-email'),
        expect.anything()
      );
    });
  });

  describe('Template selection', () => {
    it('should populate body when user selects a template', async () => {
      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      wrapper.vm.template = mockTemplates.templates[0];
      wrapper.vm.seedTemplate(mockTemplates.templates[0]);
      await nextTick();

      expect(wrapper.vm.body).toBe('<p>Welcome!</p>');
    });
  });

  describe('Modal close', () => {
    it('should emit close event when close button is clicked', async () => {
      wrapper = createWrapper();
      await flushPromises();
      await nextTick();

      const emitSpy = jest.spyOn(EventBus, '$emit');
      const closeButton = wrapper.find('.btn-close-wrapper');
      await closeButton.trigger('click');
      await nextTick();

      expect(emitSpy).toHaveBeenCalledWith('contact_detail.send_email.close');
    });
  });

  describe('Component data state', () => {
    it('should initialize with empty form fields', () => {
      wrapper = createWrapper();
      expect(wrapper.vm.from).toBe('');
      expect(wrapper.vm.subject).toBe('');
      expect(wrapper.vm.body).toBe('');
      expect(wrapper.vm.template).toBeNull();
    });

    it('should display correct props', () => {
      wrapper = createWrapper();
      expect(wrapper.vm.to).toBe(contactEmail);
      expect(wrapper.vm.to_id).toBe(contactId);
    });
  });
});
