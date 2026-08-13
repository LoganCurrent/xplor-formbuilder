import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import FormAdvancedMbo from '@/components/Forms/Form/FormAdvancedMbo.vue';
import * as api from '@/api';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  vendorIntegration: {
    get: jest.fn().mockReturnValue(Promise.resolve([])),
    create: jest.fn().mockReturnValue(Promise.resolve()),
    delete: jest.fn().mockReturnValue(Promise.resolve()),
    getAvailableIntegrations: jest.fn().mockReturnValue(
      Promise.resolve([
        {
          id: 1,
          vendor: 'MINDBODY',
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
  getFormMBORequiredFields: jest
    .fn()
    .mockReturnValue(Promise.resolve({ required_fields: [] })),
  updateForm: jest.fn().mockReturnValue(Promise.resolve()),
}));

describe('FormAdvancedMbo.vue', () => {
  const renderCompoennt = (propsData) => {
    const mocksOpts = createDefaultMocks();

    mocksOpts.mocks.$store.state.user.current_account.active_vendors = [
      'mindbody',
    ];
    mocksOpts.mocks.$store.getters.currentUserActiveVendor = 'mindbody';

    return render(FormAdvancedMbo, {
      ...mocksOpts,
      propsData,
    });
  };

  let advancedFormFieldProps;
  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/integrations': {
        integrations: [
          { vendor: 'mindbody', confirmed: true, identifier: 11983 },
        ],
      },
    });

    advancedFormFieldProps = {
      form: {
        id: 456,
        settings: {
          sync: {
            active: false,
            vendor: 'mindbody',
            fields: [
              'first_name',
              'last_name',
              'phone',
              'address',
              'emg_contact',
            ],
          },
          redirect: {
            active: true,
            type: 'url',
            url: 'http://brandbot.dev',
          },
          notification: {
            email: 'brand.bot@brandbot.dev',
          },
        },
        fields: [],
      },
    };
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('Renders properly from default state', async () => {
    renderCompoennt(advancedFormFieldProps);
    const header = await screen.findByText('Advanced Options');
    expect(header).toBeInTheDocument();

    const integrationHeader = await screen.findByText(
      'Integration with Booking Software: Mindbody'
    );
    expect(integrationHeader).toBeInTheDocument();
  });

  it('Form redirect functionality is working as expected URL type', async () => {
    renderCompoennt(advancedFormFieldProps);

    const redirectRadio = await screen.findByLabelText('Yes, redirect them');
    expect(redirectRadio).toBeInTheDocument();

    const redirectSelect = await screen.findByPlaceholderText('Redirect To');
    expect(redirectSelect).toBeInTheDocument();

    const [urlInput] = await screen.findAllByPlaceholderText('URL');
    expect(urlInput).toBeInTheDocument();
  });

  it('Form redirect functionality is working as expected PDF type', async () => {
    advancedFormFieldProps.form.settings.redirect.type = 'pdf';

    renderCompoennt(advancedFormFieldProps);

    const redirectRadio = await screen.findByLabelText('Yes, redirect them');
    expect(redirectRadio).toBeInTheDocument();

    const redirectSelect = await screen.findByPlaceholderText('Redirect To');
    expect(redirectSelect).toBeInTheDocument();

    const [pdfInput] = await screen.findAllByPlaceholderText('PDF File');
    expect(pdfInput).toBeInTheDocument();
  });

  it('Form notification are enabled and emails are set properly', async () => {
    advancedFormFieldProps.form.settings.redirect.active = false;

    const { container } = renderCompoennt(advancedFormFieldProps);

    const redirectRadio = await screen.findByLabelText('Yes, redirect them');
    expect(redirectRadio).toBeInTheDocument();

    const [notificationEmailInput] =
      await screen.findAllByPlaceholderText('Email');
    expect(notificationEmailInput).toBeInTheDocument();

    const messageInput = container.querySelector('[data-test-message-input]');
    expect(messageInput).toBeTruthy();
    expect(messageInput).toBeInTheDocument();
  });

  it('Vendor integration functionality works as expected', async () => {
    advancedFormFieldProps.form.settings.sync.active = true;

    const { container } = renderCompoennt(advancedFormFieldProps);

    const vendorSyncToggle = await screen.findByLabelText(
      'Yes, update or create them'
    );
    expect(vendorSyncToggle).toBeInTheDocument();

    const syncSaveButton = container.querySelector('[data-test-sync-save]');
    expect(syncSaveButton).toBeInTheDocument();
    fireEvent.click(syncSaveButton);

    await waitFor(() => {
      expect(api.vendorIntegration.create).toHaveBeenCalled();
    });
    // calls is an array or args, and args is an array of, well, params
    const [[payload]] = api.vendorIntegration.create.mock.calls;

    // Check whether the integration site_id is being passed to the integration API
    expect(payload.attributes.site_id).toEqual(11983);

    // check whether correct sync fields are being passed.
    expect(payload.attributes.fields).toEqual([
      'first_name',
      'last_name',
      'phone',
      'address',
      'emg_contact',
    ]);
  });

  it('Vendor integration toggle is disabled when the form is locked', async () => {
    advancedFormFieldProps.form.access = 'READ_ONLY';

    renderCompoennt(advancedFormFieldProps);

    const vendorSyncToggle = await screen.findByLabelText(
      'Yes, update or create them'
    );
    expect(vendorSyncToggle).toBeDisabled();
  });

  it('disables sync save button when form is archived', async () => {
    advancedFormFieldProps.form.deleted_at = '2024-11-22T09:09:11.680Z';
    renderCompoennt(advancedFormFieldProps);

    const [saveButton] = await screen.findAllByText('Save');
    expect(saveButton).toBeDisabled();
  });

  it('returns true for isFormDisabled computed when deleted_at is set', async () => {
    advancedFormFieldProps.form.access = 'STANDARD';
    advancedFormFieldProps.form.deleted_at = '2024-11-22T09:09:11.680Z';

    renderCompoennt(advancedFormFieldProps);

    const [saveButton] = await screen.findAllByText('Save');
    expect(saveButton).toBeDisabled();
  });
});
