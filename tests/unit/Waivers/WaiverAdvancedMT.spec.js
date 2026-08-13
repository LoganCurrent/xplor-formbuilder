import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import WaiverAdancedMT from '@/components/Waivers/Waiver/WaiverAdancedMT.vue';
import { createDefaultMocks, getWrapperProps } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';
import waiver from 'tests/mock-data/waivers';

jest.mock('@/api/AuthAxios');

jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  getMTWaivers: jest
    .fn()
    .mockResolvedValue({ waivers: [], linked_waiver: null }),
  updateForm: jest.fn().mockResolvedValue({ message: 'Success' }),
  vendorIntegration: {
    get: jest.fn().mockReturnValue(Promise.resolve([])),
    create: jest.fn().mockReturnValue(Promise.resolve()),
    delete: jest.fn().mockReturnValue(Promise.resolve()),
    getActiveIntegrations: jest.fn().mockReturnValue([]),
    getAvailableIntegrations: jest.fn().mockReturnValue(
      Promise.resolve([
        {
          id: 1,
          vendor: 'MARIANATEK',
          task: 'CREATE_USER',
          sync: true,
          url: 'https://api.dev.xplorcs.com/forms-v2/mbo-create-user',
          created_at: '2024-08-20T09:18:22.148Z',
          updated_at: '2024-08-20T09:18:22.148Z',
          deleted_at: null,
        },
      ])
    ),
  },
}));

jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
  $on: jest.fn(),
  $off: jest.fn(),
}));

describe('WaiverAdancedMT.vue', () => {
  let wrapper;

  const renderComponent = ({
    formProps = {},
    featureFlagsOverrides = {},
    stateOverrides = {},
    gettersOverrides = {},
    /** When false, mount real ValidatedEmailInput so ref/emailInput.validate() exists (Vue 3 + script setup). */
    stubValidatedEmailInput = true,
  }) => {
    const defaultFormProps = {
      ...waiver,
      access: 'STANDARD',
      ...formProps,
    };

    const mocksOpts = createDefaultMocks({
      featureFlags: featureFlagsOverrides,
      state: stateOverrides,
      getters: gettersOverrides,
    });

    const stubs = [
      'router-link',
      'WaiverMTRadioButtons',
      ...(stubValidatedEmailInput ? ['ValidatedEmailInput'] : []),
      'ApolloInput',
      'MergeTagSelector',
    ];

    wrapper = mount(WaiverAdancedMT, {
      propsData: {
        form: defaultFormProps,
      },
      ...mocksOpts,
      stubs,
    });
    return wrapper;
  };

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/assets/pdfs': { pdfs: [] },
      'accounts/marianatek/linked-locations': { locations: [{ id: 1 }] },
      'accounts/integrations': {
        integrations: [
          { vendor: 'marianatek', confirmed: true, identifier: 11983 },
        ],
      },
    });
    jest.clearAllMocks();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    wrapper?.unmount();
    wrapper = null;
  });

  it('Waiver linking is disabled when the form is locked', async () => {
    renderComponent({
      formProps: { access: 'READ_ONLY' },
    });

    await flushPromises();

    // ApolloChoicelist passes disabled prop
    const choicelist = wrapper.find('[link-waiver-to-mt-radio]');
    expect(getWrapperProps(choicelist).disabled).toBe(true);
  });

  it('Waiver linking is enabled when the form is not locked', async () => {
    renderComponent({
      formProps: { access: 'STANDARD' },
    });

    await flushPromises();

    const radioButtons = wrapper.findAll('[link-waiver-to-mt-radio]');
    for (let i = 0; i < radioButtons.length; i++) {
      expect(radioButtons.at(i).classes()).not.toContain('is-disabled');
    }

    expect(wrapper.find('[data-test-integration-label]').exists()).toBe(false);
  });

  describe('Merge Tag Functionality', () => {
    const mockMergeTags = [
      {
        id: 1,
        identifier: 'class_schedule_url',
        label: 'Class Schedule URL',
        value: 'https://example.com/schedule',
        franchise: 1,
        type: 'url',
      },
      {
        id: 2,
        identifier: 'location_url',
        label: 'Location URL',
        value: 'https://example.com/location',
        franchise: 1,
        type: 'url',
      },
      {
        id: 3,
        identifier: 'text_tag',
        label: 'Text Tag',
        value: 'Some text',
        franchise: 1,
        type: 'text',
      },
      {
        id: 4,
        identifier: 'account_url',
        label: 'Account URL',
        value: 'https://account.example.com',
        franchise: 0,
        type: 'url',
      },
    ];

    it('should filter merge tags to show only HQ merge tags with URL type', async () => {
      renderComponent({
        stateOverrides: {
          user: {
            current_account: {
              active_vendors: ['marianatek'],
              merge_tags: mockMergeTags,
              is_child: false,
            },
            is_super: true,
          },
        },
      });

      await flushPromises();

      expect(wrapper.vm.filteredMergeTags).toHaveLength(2);
      expect(wrapper.vm.filteredMergeTags[0].identifier).toBe(
        'class_schedule_url'
      );
      expect(wrapper.vm.filteredMergeTags[1].identifier).toBe('location_url');

      const identifiers = wrapper.vm.filteredMergeTags.map(
        (tag) => tag.identifier
      );
      expect(identifiers).not.toContain('text_tag');
      expect(identifiers).not.toContain('account_url');
    });

    it('should show merge tag select dropdown when feature flag is enabled and redirect is active', async () => {
      renderComponent({
        formProps: {
          settings: {
            ...waiver.settings,
            redirect: {
              active: true,
              type: 'url',
              url: '',
              message: 'You have successfully completed your form!',
            },
          },
        },
        stateOverrides: {
          user: {
            current_account: {
              active_vendors: ['marianatek'],
              merge_tags: mockMergeTags,
              is_child: false,
            },
            is_super: true,
          },
        },
      });

      await flushPromises();

      expect(wrapper.vm.redirect.active).toBe(true);
      expect(wrapper.vm.redirect.type).toBe('url');

      // Verify that merge tag choices are available when feature flag is enabled and redirect is active
      expect(wrapper.vm.filteredMergeTags.length).toBeGreaterThan(0);
      expect(wrapper.vm.mergeTagChoices.length).toBeGreaterThan(0);

      // Check that the merge tag choices have the correct structure
      wrapper.vm.mergeTagChoices.forEach((choice) => {
        expect(choice).toHaveProperty('label');
        expect(choice).toHaveProperty('value');
        expect(choice.value).toMatch(/\[%.*%\]/);
      });
    });

    it('should validate merge tags correctly and show appropriate error messages', async () => {
      renderComponent({
        stateOverrides: {
          user: {
            current_account: {
              active_vendors: ['marianatek'],
              merge_tags: mockMergeTags,
              is_child: false,
            },
            is_super: true,
          },
        },
      });

      await flushPromises();

      wrapper.vm.redirect.url = '[%class_schedule_url%]';
      wrapper.vm.validateUrl();
      expect(wrapper.vm.urlValidationError).toBe('');
      expect(wrapper.vm.mergeTagValidationError).toBe('');

      wrapper.vm.redirect.url = '[%invalid_tag%]';
      wrapper.vm.validateUrl();
      expect(wrapper.vm.mergeTagValidationError).toContain(
        'Invalid merge tags: [%invalid_tag%]'
      );

      wrapper.vm.redirect.url = 'https://example.com';
      wrapper.vm.validateUrl();
      expect(wrapper.vm.urlValidationError).toBe('');
      expect(wrapper.vm.mergeTagValidationError).toBe('');

      wrapper.vm.redirect.url = 'not-a-valid-url';
      wrapper.vm.validateUrl();
      expect(wrapper.vm.urlValidationError).toBe('Please enter a valid URL');
    });
  });

  describe('Apollo Component Integration', () => {
    it('should initialize redirect settings correctly', async () => {
      renderComponent({
        formProps: {
          settings: {
            ...waiver.settings,
            redirect: {
              active: true,
              type: 'url',
              url: '',
              message: 'You have successfully completed your form!',
            },
          },
        },
      });

      await flushPromises();

      expect(wrapper.vm.redirect.active).toBe(true);
      expect(wrapper.vm.redirect.type).toBe('url');
      expect(wrapper.vm.redirect.url).toBe('');
    });

    it('should have correct redirect type choices', async () => {
      renderComponent({});

      await flushPromises();

      expect(wrapper.vm.redirectTypeChoices).toHaveLength(2);
      expect(wrapper.vm.redirectTypeChoices[0]).toEqual({
        label: 'URL',
        value: 'url',
      });
      expect(wrapper.vm.redirectTypeChoices[1]).toEqual({
        label: 'PDF File',
        value: 'pdf',
      });
    });

    it('should handle redirect state changes correctly', async () => {
      renderComponent({});

      await flushPromises();

      expect(wrapper.vm.redirect.active).toBe(false);

      wrapper.vm.redirect.active = true;
      await flushPromises();

      expect(wrapper.vm.redirect.active).toBe(true);
    });

    it('should generate merge tag choices correctly', async () => {
      const testMergeTags = [
        {
          id: 1,
          identifier: 'class_schedule_url',
          label: 'Class Schedule URL',
          value: 'https://example.com/schedule',
          franchise: 1,
          type: 'url',
        },
        {
          id: 2,
          identifier: 'location_url',
          label: 'Location URL',
          value: 'https://example.com/location',
          franchise: 1,
          type: 'url',
        },
      ];

      renderComponent({
        stateOverrides: {
          user: {
            current_account: {
              active_vendors: ['marianatek'],
              merge_tags: testMergeTags,
              is_child: false,
            },
            is_super: true,
          },
        },
      });

      await flushPromises();

      expect(wrapper.vm.mergeTagChoices).toHaveLength(2);
      expect(wrapper.vm.mergeTagChoices[0]).toEqual({
        label: '[%class_schedule_url%] - https://example.com/schedule',
        value: '[%class_schedule_url%]',
      });
      expect(wrapper.vm.mergeTagChoices[1]).toEqual({
        label: '[%location_url%] - https://example.com/location',
        value: '[%location_url%]',
      });
    });
  });

  describe('Email Input and Validation', () => {
    beforeEach(() => {
      jest.clearAllMocks();
    });

    it('renders ValidatedEmailInput when merge tags feature flag is enabled', async () => {
      renderComponent({
        featureFlagsOverrides: { enableMergeTagsInFormsAndWaivers: true },
      });

      await flushPromises();

      const validatedInput = wrapper.findComponent({
        name: 'ValidatedEmailInput',
      });
      expect(validatedInput.exists()).toBe(true);
    });

    it('renders ApolloInput when merge tags feature flag is disabled', async () => {
      renderComponent({
        featureFlagsOverrides: { enableMergeTagsInFormsAndWaivers: false },
      });

      await flushPromises();

      const apolloInput = wrapper.find('[data-test-notification-email-input]');
      expect(apolloInput.exists()).toBe(true);
    });

    it('validates email before saving when feature flag is enabled', async () => {
      renderComponent({
        featureFlagsOverrides: { enableMergeTagsInFormsAndWaivers: true },
        stubValidatedEmailInput: false,
      });

      await flushPromises();
      await nextTick();

      const emailRef = wrapper.vm.$refs.emailInput;
      expect(emailRef).toBeDefined();
      const validateSpy = jest.fn(() => true);
      emailRef.validate = validateSpy;

      wrapper.vm.saveNotification();

      expect(validateSpy).toHaveBeenCalled();
    });

    it('includes mergeTags in save payload when feature flag is enabled', async () => {
      const { updateForm } = require('@/api');

      renderComponent({
        featureFlagsOverrides: { enableMergeTagsInFormsAndWaivers: true },
        stubValidatedEmailInput: false,
      });

      await flushPromises();

      wrapper.vm.notification = { active: true, email: 'test@waiver.com' };
      wrapper.vm.mergeTags = ['waiver-tag1', 'waiver-tag2'];

      wrapper.vm.saveNotification();

      expect(updateForm).toHaveBeenCalledWith(
        waiver.id,
        expect.objectContaining({
          settings: expect.objectContaining({
            notification: expect.objectContaining({
              mergeTags: ['waiver-tag1', 'waiver-tag2'],
            }),
          }),
        })
      );
    });
  });

  describe('Redirect Type Detection', () => {
    it('should set redirect type to "pdf" when URL ends with .pdf', async () => {
      renderComponent({
        formProps: {
          settings: {
            ...waiver.settings,
            redirect: {
              active: true,
              url: 'https://example.com/document.pdf',
              message: 'Test message',
            },
          },
        },
      });

      await flushPromises();

      expect(wrapper.vm.redirect.type).toBe('pdf');
    });

    it('should set redirect type to "url" when URL does not end with .pdf', async () => {
      renderComponent({
        formProps: {
          settings: {
            ...waiver.settings,
            redirect: {
              active: true,
              url: 'https://example.com/page',
              message: 'Test message',
            },
          },
        },
      });

      await flushPromises();

      expect(wrapper.vm.redirect.type).toBe('url');
    });

    it('should not set redirect type when URL is null', async () => {
      renderComponent({
        formProps: {
          settings: {
            ...waiver.settings,
            redirect: {
              active: true,
              url: null,
              message: 'Test message',
            },
          },
        },
      });

      await flushPromises();

      expect(wrapper.vm.redirect.type).toBe('url');
    });
  });

  describe('Redirect URL with Merge Tags (Feature Flag Enabled)', () => {
    const mockMergeTags = [
      {
        id: 1,
        identifier: 'class_schedule_url',
        label: 'Class Schedule URL',
        value: 'https://example.com/schedule',
        franchise: 1,
        type: 'url',
      },
      {
        id: 2,
        identifier: 'location_url',
        label: 'Location URL',
        value: 'https://example.com/location',
        franchise: 1,
        type: 'url',
      },
    ];

    it('should show ApolloNumberOrMergeTagInput when feature flag is enabled and isHQ is true', async () => {
      renderComponent({
        formProps: {
          settings: {
            ...waiver.settings,
            redirect: {
              active: true,
              type: 'url',
              url: '',
              message: 'You have successfully completed your form!',
            },
          },
        },
        gettersOverrides: { isHQ: true },
        stateOverrides: {
          user: {
            current_account: {
              active_vendors: ['marianatek'],
              merge_tags: mockMergeTags,
              is_child: false,
            },
            is_super: true,
          },
        },
        featureFlagsOverrides: { enableMergeTagsInFormsAndWaivers: true },
      });

      await flushPromises();

      wrapper.vm.redirect.active = true;
      wrapper.vm.redirect.type = 'url';
      await nextTick();

      const mergeTagInput = wrapper.find('[data-test-merge-tag-select]');
      expect(mergeTagInput.exists()).toBe(true);
    });

    it('should show resolvedRedirectUrl for non-HQ users when feature flag is enabled', async () => {
      renderComponent({
        formProps: {
          settings: {
            ...waiver.settings,
            redirect: {
              active: true,
              type: 'url',
              url: '[%class_schedule_url%]',
              message: 'You have successfully completed your form!',
            },
          },
        },
        gettersOverrides: { isHQ: false },
        stateOverrides: {
          user: {
            current_account: {
              active_vendors: ['marianatek'],
              merge_tags: mockMergeTags,
              is_child: false,
            },
            is_super: true,
          },
        },
      });

      await flushPromises();

      wrapper.vm.redirect.active = true;
      wrapper.vm.redirect.type = 'url';
      await nextTick();

      expect(wrapper.vm.resolvedRedirectUrl).toBe(
        'https://example.com/schedule'
      );
    });

    it('should return null for resolvedRedirectUrl when merge tag has no value', async () => {
      const mergeTagsWithoutValue = [
        {
          id: 1,
          identifier: 'class_schedule_url',
          label: 'Class Schedule URL',
          value: null,
          franchise: 1,
          type: 'url',
        },
      ];

      renderComponent({
        formProps: {
          settings: {
            ...waiver.settings,
            redirect: {
              active: true,
              type: 'url',
              url: '[%class_schedule_url%]',
              message: 'You have successfully completed your form!',
            },
          },
        },
        gettersOverrides: { isHQ: false },
        stateOverrides: {
          user: {
            current_account: {
              active_vendors: ['marianatek'],
              merge_tags: mergeTagsWithoutValue,
              is_child: false,
            },
            is_super: true,
          },
        },
      });

      await flushPromises();

      expect(wrapper.vm.resolvedRedirectUrl).toBeNull();
    });

    it('should resolve multiple merge tags in URL', async () => {
      const mergeTags = [
        {
          id: 1,
          identifier: 'base_url',
          label: 'Base URL',
          value: 'https://example.com',
          franchise: 1,
          type: 'url',
        },
        {
          id: 2,
          identifier: 'path',
          label: 'Path',
          value: '/schedule',
          franchise: 1,
          type: 'url',
        },
      ];

      renderComponent({
        formProps: {
          settings: {
            ...waiver.settings,
            redirect: {
              active: true,
              type: 'url',
              url: '[%base_url%][%path%]',
              message: 'You have successfully completed your form!',
            },
          },
        },
        gettersOverrides: { isHQ: false },
        stateOverrides: {
          user: {
            current_account: {
              active_vendors: ['marianatek'],
              merge_tags: mergeTags,
              is_child: false,
            },
            is_super: true,
          },
        },
      });

      await flushPromises();

      expect(wrapper.vm.resolvedRedirectUrl).toBe(
        'https://example.com/schedule'
      );
    });
  });
});
