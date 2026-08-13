import { shallowMount } from '@vue/test-utils';
import ValidatedEmailInput from '@/components/lib/ValidatedEmailInput.vue';
import { createDefaultMocks } from 'tests/test-helpers';

const createWrapper = (props = {}) => {
  return shallowMount(ValidatedEmailInput, {
    propsData: {
      email: '',
      testId: 'test-input',
      ...props,
    },
    ...createDefaultMocks({ featureFlags: { enableMergeTagsInFormsAndWaivers: true } }),
    stubs: {
      ApolloInput: {
        name: 'ApolloInput',
        template: '<input class="apollo-input-stub" />',
        props: {
          dataTestNotificationEmailInput: String,
          error: String,
          placeholder: String,
          value: String,
        },
      },
    },
  });
};

describe('ValidatedEmailInput', () => {
  let wrapper;

  beforeEach(() => {
    wrapper = createWrapper();
  });

  describe('Email Validation', () => {
    it('validates single valid email correctly', async () => {
      wrapper.vm.localEmail = 'test@example.com';
      wrapper.vm.validateEmails();

      expect(wrapper.vm.emailValidationError).toBe('');
    });

    it('validates multiple valid emails correctly', async () => {
      wrapper.vm.localEmail = 'test1@example.com, test2@example.com';
      wrapper.vm.validateEmails();

      expect(wrapper.vm.emailValidationError).toBe('');
    });

    it('shows error for invalid email', async () => {
      wrapper.vm.localEmail = 'invalid-email';
      wrapper.vm.validateEmails();

      expect(wrapper.vm.emailValidationError).toBe(
        'Please enter a valid email'
      );
    });

    it('allows empty email input', async () => {
      wrapper.vm.localEmail = '';
      wrapper.vm.validateEmails();

      expect(wrapper.vm.emailValidationError).toBe('');
    });

    it('handles whitespace-only emails correctly', async () => {
      wrapper.vm.localEmail = '   ';
      wrapper.vm.validateEmails();

      expect(wrapper.vm.emailValidationError).toBe('');
    });

    it('handles emails with extra commas and spaces', async () => {
      wrapper.vm.localEmail = ' test1@example.com ,  , test2@example.com ';
      wrapper.vm.validateEmails();

      expect(wrapper.vm.emailValidationError).toBe('');
    });
  });
});
