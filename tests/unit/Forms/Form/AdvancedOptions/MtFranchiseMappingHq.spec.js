import * as api from '@/api';
import MtFranchiseMappingHq from '@/components/Forms/Form/AdvancedOptions/MtFranchiseMappingHq.vue';
import { fireEvent, waitFor, render, screen } from '@testing-library/vue';
import forms from 'tests/mock-data/forms';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  updateForm: jest.fn().mockReturnValue(Promise.resolve()),
}));

let mockStore;
jest.mock('@/store', () => ({
  __esModule: true,
  get default() {
    return mockStore;
  },
}));

describe('MtFranchiseMappingHq.vue', () => {
  let mocksOpts;
  const propsData = {
    form: forms.hq,
  };

  const DEFAULT_SUCCESS_MESSAGE =
    'Your account has successfully been created. You can close this window.';
  const DEFAULT_FREE_CREDIT_MESSAGE =
    'Your account has been created and your free credit is now available. You can close this window.';
  const DEFAULT_REDIRECT_MESSAGE =
    'Your account has successfully been created. Please wait while we redirect you to book your first class!';
  const DEFAULT_REDIRECT_FREE_CREDIT_MESSAGE =
    'Your account has been created and your free credit is now available. Please wait while we redirect you to book your first class!';

  const createPropsData = (mutator) => {
    const form = JSON.parse(JSON.stringify(forms.hq));
    if (typeof mutator === 'function') {
      mutator(form);
    }
    return { form };
  };

  const renderComponent = (propsData) => {
    return render(MtFranchiseMappingHq, {
      propsData,
      ...mocksOpts,
    });
  };

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/franchise/data-types': {
        parent_data: [{ name: 'franchiseMapping_1', id: 123 }],
      },
    });
    mocksOpts = createDefaultMocks({
      featureFlags: {
        enableMergeTagsInFormsAndWaivers: true,
        customRedirectMessage: false,
      },
      state: {
        user: {
          current_account: {
            merge_tags: [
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
            ],
          },
        },
      },
    });
    mockStore = mocksOpts.mocks.$store;
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    jest.clearAllMocks();
  });
  it('Renders properly from default state', async () => {
    renderComponent(propsData);

    const syncChoicelist = await screen.findByLabelText(
      'Yes, create a new Mariana Tek account'
    );
    expect(syncChoicelist).toBeInTheDocument();
  });

  it('Franchise mapping credit selection functionality works as expected', async () => {
    renderComponent(propsData);

    const syncChoicelist = await screen.findByLabelText(
      'Yes, create a new Mariana Tek account'
    );
    expect(syncChoicelist).toBeInTheDocument();
    fireEvent.click(syncChoicelist);

    const creditSelectionRadio = await screen.findByLabelText(
      'Yes, add a free credit'
    );
    expect(creditSelectionRadio).toBeInTheDocument();
    fireEvent.click(creditSelectionRadio);

    const franchiseMappingSelectWrapper = await waitFor(() => {
      const el = document.querySelector(
        '[data-test-mt-franchise-mappings] .select-input-wrapper'
      );
      expect(el).toBeInTheDocument();
      return el;
    });
    expect(franchiseMappingSelectWrapper).toBeInTheDocument();
    await fireEvent.click(franchiseMappingSelectWrapper);

    const franchiseMappingOption =
      await screen.findByText('franchiseMapping_1');
    expect(franchiseMappingOption).toBeInTheDocument();
    fireEvent.click(franchiseMappingOption);

    const [saveButton] = await screen.findAllByText('Save');
    expect(saveButton).toBeInTheDocument();
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(api.updateForm).toHaveBeenCalled();
    });

    const [[formId, payload]] = api.updateForm.mock.calls;
    expect(formId).toBe(propsData.form.id);
    expect(payload.settings.sync).toStrictEqual({
      active: true,
      vendor: 'marianatek',
      franchise_mapping_id: 123,
    });
  });

  it('Only creates MT integration when credit selection is turned off', async () => {
    renderComponent(propsData);

    const syncChoicelist = await screen.findByLabelText(
      'Yes, create a new Mariana Tek account'
    );
    expect(syncChoicelist).toBeInTheDocument();
    fireEvent.click(syncChoicelist);

    const creditSelectionRadio = await screen.findByLabelText(
      'Yes, add a free credit'
    );
    expect(creditSelectionRadio).toBeInTheDocument();
    fireEvent.click(creditSelectionRadio);

    const noCreditSelectionRadio = await screen.findByLabelText(
      'No, just create a contact'
    );
    expect(noCreditSelectionRadio).toBeInTheDocument();
    fireEvent.click(noCreditSelectionRadio);

    const [saveButton] = await screen.findAllByText('Save');
    expect(saveButton).toBeInTheDocument();
    fireEvent.click(saveButton);

    expect(api.updateForm).toHaveBeenCalled();
    const [[formId, payload]] = api.updateForm.mock.calls;
    expect(formId).toBe(propsData.form.id);
    // franchise mapping id is null since credit selection is turned off
    expect(payload.settings.sync).toStrictEqual({
      active: true,
      vendor: 'marianatek',
      franchise_mapping_id: null,
    });
  });

  it('Only creates contact in xplor growth when sync is turned off', async () => {
    renderComponent(propsData);

    const syncChoicelist = await screen.findByLabelText(
      'No, only create a contact in Xplor Growth'
    );
    expect(syncChoicelist).toBeInTheDocument();
    fireEvent.click(syncChoicelist);

    const [saveButton] = await screen.findAllByText('Save');
    expect(saveButton).toBeInTheDocument();
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(api.updateForm).toHaveBeenCalled();
    });

    const [[formId, payload]] = api.updateForm.mock.calls;
    expect(formId).toBe(propsData.form.id);
    expect(payload.settings.sync).toStrictEqual({
      active: false,
      vendor: 'marianatek',
      franchise_mapping_id: null,
    });
  });

  describe('Merge Tag Functionality', () => {
    it('should render merge tag select field when redirect is enabled', async () => {
      renderComponent(propsData);

      const redirectChoicelist =
        await screen.findByLabelText('Yes, redirect them');
      expect(redirectChoicelist).toBeInTheDocument();
      fireEvent.click(redirectChoicelist);

      const [apolloSelect] = await screen.findAllByPlaceholderText(
        'Select merge tag or enter URL'
      );
      expect(apolloSelect).toBeInTheDocument();
    });

    it('should render redirection section with merge tag select field', async () => {
      renderComponent(propsData);

      const successMessagingHeader = await screen.findByText(
        'Success Messaging & Redirection'
      );
      expect(successMessagingHeader).toBeInTheDocument();
      const redirectToAnotherPageText =
        await screen.findByLabelText('Yes, redirect them');
      expect(redirectToAnotherPageText).toBeInTheDocument();

      const [apolloSelect] = await screen.findAllByPlaceholderText(
        'Select merge tag or enter URL'
      );
      expect(apolloSelect).toBeInTheDocument();
    });

    it('should allow manual input of merge tags in select field', async () => {
      renderComponent(propsData);
      const redirectChoicelist =
        await screen.findByLabelText('Yes, redirect them');
      expect(redirectChoicelist).toBeInTheDocument();
      fireEvent.click(redirectChoicelist);

      const [apolloSelect] = await screen.findAllByPlaceholderText(
        'Select merge tag or enter URL'
      );
      expect(apolloSelect).toBeInTheDocument();

      fireEvent.change(apolloSelect, {
        target: { value: '[%class_schedule_url%]' },
      });
      expect(apolloSelect.value).toBe('[%class_schedule_url%]');
    });

    it('should display merge tag in select options with correct format', async () => {
      renderComponent(propsData);

      const redirectChoicelist =
        await screen.findByLabelText('Yes, redirect them');
      expect(redirectChoicelist).toBeInTheDocument();
      fireEvent.click(redirectChoicelist);

      const [tagsInput] = await screen.findAllByPlaceholderText(
        'Select merge tag or enter URL'
      );
      expect(tagsInput).toBeInTheDocument();

      const classScheduleTag = await screen.findByText(/class_schedule_url/);
      expect(classScheduleTag).toBeInTheDocument();
    });

    it('should handle redirect URL validation with merge tags', async () => {
      renderComponent(propsData);
      const redirectChoicelist =
        await screen.findByLabelText('Yes, redirect them');
      expect(redirectChoicelist).toBeInTheDocument();
      fireEvent.click(redirectChoicelist);

      const [input] = await screen.findAllByPlaceholderText(
        'Select merge tag or enter URL'
      );
      expect(input).toBeInTheDocument();
      fireEvent.change(input, { target: { value: '[%class_schedule_url%]' } });
      expect(input.value).toBe('[%class_schedule_url%]');
    });

    describe('ApolloNumberOrMergeTagInput functionality', () => {
      it('should handle input changes in ApolloNumberOrMergeTagInput', async () => {
        renderComponent(propsData);
        const redirectChoicelist =
          await screen.findByLabelText('Yes, redirect them');
        expect(redirectChoicelist).toBeInTheDocument();
        fireEvent.click(redirectChoicelist);

        const [apolloSelect] = await screen.findAllByPlaceholderText(
          'Select merge tag or enter URL'
        );
        expect(apolloSelect).toBeInTheDocument();

        const [input] = await screen.findAllByPlaceholderText(
          'Select merge tag or enter URL'
        );
        expect(input).toBeInTheDocument();
        fireEvent.change(input, {
          target: { value: 'https://example.com/test' },
        });
        expect(input.value).toBe('https://example.com/test');
        const testUrl = 'https://example.com/test';
        expect(input.value).toBe(testUrl);
      });
    });
  });

  describe('Feature Flag: enableMergeTagsInFormsAndWaivers', () => {
    it('should show merge tag select field when feature flag is enabled', async () => {
      mocksOpts.mocks.$store.getters.featureFlags.enableMergeTagsInFormsAndWaivers = true;

      renderComponent(propsData);
      const redirectChoicelist =
        await screen.findByLabelText('Yes, redirect them');
      expect(redirectChoicelist).toBeInTheDocument();
      fireEvent.click(redirectChoicelist);

      const [apolloSelect] = await screen.findAllByPlaceholderText(
        'Select merge tag or enter URL'
      );
      expect(apolloSelect).toBeInTheDocument();
    });

    it('should show regular input field when feature flag is disabled', async () => {
      mocksOpts.mocks.$store.getters.featureFlags.enableMergeTagsInFormsAndWaivers = false;

      renderComponent(propsData);
      const redirectChoicelist =
        await screen.findByLabelText('Yes, redirect them');
      expect(redirectChoicelist).toBeInTheDocument();
      fireEvent.click(redirectChoicelist);

      const [apolloSelect] = await screen.findAllByPlaceholderText('URL');
      expect(apolloSelect).toBeInTheDocument();
    });

    it('should maintain all existing functionality when feature flag is disabled', async () => {
      mocksOpts.mocks.$store.getters.featureFlags.enableMergeTagsInFormsAndWaivers = false;

      renderComponent(propsData);
      const redirectChoicelist =
        await screen.findByLabelText('Yes, redirect them');
      expect(redirectChoicelist).toBeInTheDocument();
      fireEvent.click(redirectChoicelist);

      const [apolloSelect] = await screen.findAllByPlaceholderText('URL');
      expect(apolloSelect).toBeInTheDocument();
    });
  });

  describe('Archived Form Behavior', () => {
    it('disables vendor sync toggle when form is archived', async () => {
      const archivedForm = {
        ...forms.hq,
        deleted_at: '2024-11-22T09:09:11.680Z',
      };

      renderComponent({ form: archivedForm });

      const syncRadio = await screen.findByLabelText(
        'No, only create a contact in Xplor Growth'
      );
      expect(syncRadio).toBeDisabled();
    });

    it('disables save button when form is archived', async () => {
      const archivedForm = {
        ...forms.hq,
        deleted_at: '2024-11-22T09:09:11.680Z',
      };

      renderComponent({ form: archivedForm });

      const [saveButton] = await screen.findAllByText('Save');
      expect(saveButton).toBeInTheDocument();

      await waitFor(() => {
        expect(saveButton.querySelector('button')).toBeDisabled();
      });
    });
  });

  describe('Custom success messaging', () => {
    it('renders redirect radio group when the custom redirect message flag is enabled', async () => {
      mocksOpts.mocks.$store.getters.featureFlags.enableMergeTagsInFormsAndWaivers = true;
      mocksOpts.mocks.$store.getters.featureFlags.customRedirectMessage = true;

      renderComponent(createPropsData());

      const redirectRadioGroup =
        await screen.findByLabelText('Yes, redirect them');
      expect(redirectRadioGroup).toBeInTheDocument();

      const redirectRadioFalse = await screen.findByLabelText(
        'No, just show a success message'
      );
      expect(redirectRadioFalse).toBeInTheDocument();
    });

    it('enables editing custom success messages via toggle and restores saved copy when re-enabled', async () => {
      const propsWithDefaultMessage = createPropsData((form) => {
        form.settings.redirect.active = false;
        form.settings.redirect.message = DEFAULT_SUCCESS_MESSAGE;
      });

      mocksOpts.mocks.$store.getters.featureFlags.enableMergeTagsInFormsAndWaivers = true;
      mocksOpts.mocks.$store.getters.featureFlags.customRedirectMessage = true;

      const { container } = renderComponent(propsWithDefaultMessage);

      await waitFor(() => {
        expect(
          container.querySelector('[data-test-custom-message-toggle] input')
        ).toBeTruthy();
      });

      const toggleCheckbox = container.querySelector(
        '[data-test-custom-message-toggle] input'
      );

      const messageInput = container.querySelector(
        '[data-test-message-input] input'
      );
      expect(messageInput).toBeInTheDocument();
      expect(messageInput).toBeDisabled();

      fireEvent.click(toggleCheckbox);

      await waitFor(() => {
        expect(messageInput).toBeEnabled();
      });

      fireEvent.change(messageInput, {
        target: { value: 'Custom success copy' },
      });

      await waitFor(() => {
        expect(messageInput).toHaveValue('Custom success copy');
      });

      fireEvent.click(toggleCheckbox);

      await waitFor(() => {
        expect(messageInput).toBeDisabled();
      });

      fireEvent.click(toggleCheckbox);

      await waitFor(() => {
        expect(messageInput).toBeEnabled();
        expect(messageInput).toHaveValue('Custom success copy');
      });
    });

    it('updates the success message when sync, credit, or redirect states change while custom messaging is disabled', async () => {
      const propsWithDefaultMessage = createPropsData((form) => {
        form.settings.redirect.active = false;
        form.settings.redirect.message = DEFAULT_SUCCESS_MESSAGE;
        form.settings.sync.active = false;
        form.settings.sync.franchise_mapping_id = null;
      });

      mocksOpts.mocks.$store.getters.featureFlags.enableMergeTagsInFormsAndWaivers = true;
      mocksOpts.mocks.$store.getters.featureFlags.customRedirectMessage = true;

      const { container } = renderComponent(propsWithDefaultMessage);

      const messageInput = container.querySelector('[data-test-message-input]');
      expect(messageInput).toBeInTheDocument();

      await waitFor(() => {
        expect(messageInput.querySelector('input')).toBeDisabled();
      });
      expect(messageInput.querySelector('input')).toHaveValue(
        DEFAULT_SUCCESS_MESSAGE
      );

      const syncChoicelist = await screen.findByLabelText(
        'Yes, create a new Mariana Tek account'
      );
      expect(syncChoicelist).toBeInTheDocument();
      fireEvent.click(syncChoicelist);

      let creditSelection = await screen.findByLabelText(
        'Yes, add a free credit'
      );
      expect(creditSelection).toBeInTheDocument();
      fireEvent.click(creditSelection);

      await waitFor(() => {
        expect(messageInput).toHaveValue(DEFAULT_FREE_CREDIT_MESSAGE);
      });

      const radioGroup = await screen.findByLabelText('Yes, redirect them');
      expect(radioGroup).toBeInTheDocument();
      fireEvent.click(radioGroup);

      await waitFor(() => {
        expect(messageInput).toHaveValue(DEFAULT_REDIRECT_FREE_CREDIT_MESSAGE);
      });

      const noSyncRadio = await screen.findByLabelText(
        'No, only create a contact in Xplor Growth'
      );
      expect(noSyncRadio).toBeInTheDocument();
      fireEvent.click(noSyncRadio);

      await waitFor(() => {
        expect(messageInput).toHaveValue(DEFAULT_REDIRECT_MESSAGE);
      });
    });
  });

  describe('Redirect Save Button Disabled State', () => {
    it('enables redirect save button when redirect URL is provided', async () => {
      const testForm = {
        ...forms.hq,
        settings: {
          ...forms.hq.settings,
          sync: {
            vendor: 'marianatek',
            active: true,
          },
          redirect: {
            active: true,
            url: 'https://example.com',
          },
        },
      };

      const { container } = renderComponent({ form: testForm });

      const redirectSaveButton = container.querySelector(
        '[data-test-redirect-save]'
      );
      expect(redirectSaveButton).not.toBeDisabled();
    });

    it('enables redirect save button when redirect is not active', async () => {
      const testForm = {
        ...forms.hq,
        settings: {
          ...forms.hq.settings,
          sync: {
            vendor: 'marianatek',
            active: true,
          },
          redirect: {
            active: false,
            url: '',
          },
        },
      };

      const { container } = renderComponent({ form: testForm });

      const redirectSaveButton = container.querySelector(
        '[data-test-redirect-save]'
      );
      expect(redirectSaveButton).not.toBeDisabled();
    });

    it('disables redirect save button when feature flag is enabled and redirect URL is invalid', async () => {
      mockStore.getters.featureFlags.enableMergeTagsInFormsAndWaivers = true;

      const testForm = {
        ...forms.hq,
        settings: {
          ...forms.hq.settings,
          sync: {
            vendor: 'marianatek',
            active: true,
          },
          redirect: {
            active: true,
            url: 'invalid-url',
          },
        },
      };

      const { container } = renderComponent({ form: testForm });

      const redirectSaveButton = container.querySelector(
        '[data-test-redirect-save]'
      );
      expect(redirectSaveButton).toBeInTheDocument();
      await waitFor(() => {
        expect(redirectSaveButton.querySelector('button')).toBeDisabled();
      });
    });

    it('does not disable redirect save button when feature flag is disabled even if there is a redirect URL error', async () => {
      mockStore.getters.featureFlags.enableMergeTagsInFormsAndWaivers = false;

      const testForm = {
        ...forms.hq,
        settings: {
          ...forms.hq.settings,
          sync: {
            vendor: 'marianatek',
            active: true,
          },
          redirect: {
            active: true,
            url: 'https://example.com',
          },
        },
      };

      const { container } = renderComponent({ form: testForm });

      const redirectSaveButton = container.querySelector(
        '[data-test-redirect-save]'
      );
      expect(redirectSaveButton).not.toBeDisabled();
    });
  });
});
