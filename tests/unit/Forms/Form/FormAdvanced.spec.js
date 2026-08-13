import { mount } from '@vue/test-utils';
import { fireEvent, render, screen } from '@testing-library/vue';
import FormAdvanced from '@/components/Forms/Form/FormAdvanced.vue';
import { createDefaultMocks, getWrapperProps } from 'tests/test-helpers';
import { enviromentVariables } from '@/values/enviromentValues';
import { nextTick } from 'vue';
describe('FormAdvanced.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
  });

  const advancedFormFieldProps = {
    form: {
      settings: {
        sync: {
          active: false,
          fields: [
            'first_name',
            'last_name',
            'phone',
            'address',
            'emg_contact',
            'referral_source',
          ],
          vendor: 'mindbody',
          home_location: {
            default: false,
            default_location: {
              id: '',
              name: '',
            },
          },
        },
        compedCreditActiveStatus: false,
        creditAction: {
          creditId: null,
          quantity: null,
          expirationDate: null,
          reason: null,
        },
      },
      fields: [
        {
          order: 1,
          id: 'first_name',
          label: 'First Name',
          include: true,
          type: 'text',
          required: true,
        },
        {
          order: 2,
          id: 'last_name',
          label: 'Last Name',
          include: true,
          type: 'text',
          required: true,
        },
        {
          order: 3,
          id: 'email',
          label: 'Email Address',
          include: true,
          type: 'email',
          required: true,
        },
        {
          order: 4,
          id: 'phone',
          label: 'Phone Number',
          include: true,
          type: 'tel',
          required: true,
        },
        {
          order: 5,
          id: 'password',
          label: 'Password',
          include: false,
          type: 'password',
          required: false,
        },
        {
          order: 6,
          id: 'address_1',
          label: 'Address 1',
          include: true,
          type: 'text',
          required: false,
        },
        {
          order: 7,
          id: 'address_2',
          label: 'Address 2',
          include: true,
          type: 'text',
          required: false,
        },
        {
          order: 8,
          id: 'city',
          label: 'City',
          include: true,
          type: 'text',
          required: false,
        },
        {
          order: 9,
          id: 'state',
          label: 'State',
          include: true,
          type: 'text',
          required: false,
        },
        {
          order: 10,
          id: 'zipcode',
          label: 'Zipcode / Postal Code',
          include: true,
          type: 'text',
          required: false,
        },
        {
          order: 11,
          id: 'country',
          label: 'Country',
          include: true,
          type: 'dropdown',
          required: false,
        },
        {
          order: 12,
          id: 'birthday',
          label: 'Birthday',
          include: true,
          type: 'birthday',
          required: false,
        },
        {
          order: 13,
          id: 'emg_email',
          label: 'Emergency Contact Email',
          include: false,
          type: 'email',
          required: false,
        },
        {
          order: 14,
          id: 'emg_name',
          label: 'Emergency Contact Name',
          include: false,
          type: 'text',
          required: false,
        },
        {
          order: 15,
          id: 'emg_phone',
          label: 'Emergency Contact Phone',
          include: false,
          type: 'tel',
          required: false,
        },
        {
          order: 16,
          id: 'emg_relationship',
          label: 'Emergency Contact Relationship',
          include: false,
          type: 'text',
          required: false,
        },
        {
          order: 17,
          id: 'referral_source',
          label: 'Referral Source',
          include: false,
          type: 'text',
          required: false,
        },
        {
          order: 18,
          id: 'home_location',
          label: 'Home Location',
          include: false,
          type: 'dropdown',
          required: false,
          options: [{ label: 'East Hampton', id: 48720 }],
        },
        {
          order: 19,
          id: 'mt_opt_in_sms',
          label: 'SMS Notifications',
          include: true,
          type: 'multi',
          required: false,
          options: [
            {
              label:
                'By selecting this option, you agree to receive marketing communications via sms',
            },
          ],
        },
        {
          order: 20,
          id: 'mt_opt_in_email',
          label: 'Email Notifications',
          include: true,
          type: 'multi',
          required: false,
          options: [
            {
              label:
                'By selecting this option, you agree to receive marketing communications via email',
            },
          ],
        },
        {
          order: 21,
          id: 'mt_terms_and_service',
          label: 'Terms and Conditions',
          options: [
            {
              label:
                'I agree to electronically signing the Terms of Service and Privacy Policy.',
              value: 1,
              terms_of_service_url: '',
              privacy_policy_url: '',
            },
          ],
          include: true,
          type: 'multi',
          required: true,
        },
      ],
    },
    currentVendor: '',
    saved_pdfs: [],
    notificationLoading: false,
    redirectLoading: false,
    syncLoading: false,
    requiredFields: [],
    redirect: {
      active: true,
      message: 'You have successfully completed your form!',
      url: null,
      type: 'url',
    },
    sync: {
      active: true,
      home_location: {
        default: false,
        default_location: {
          id: '',
          name: '',
        },
      },
    },
  };
  it('Renders properly from default state', async () => {
    mocksOpts.mocks.$store.state.user.current_account.active_vendors = [
      'mindbody',
      'marianatek',
    ];
    mocksOpts.mocks.$store.getters.currentUserActiveVendor = 'mindbody';

    render(FormAdvanced, {
      ...mocksOpts,
      propsData: advancedFormFieldProps,
    });
    const header = await screen.findByText('Form Advanced Options');
    expect(header).toBeInTheDocument();

    const integrationHeader = await screen.findByText(
      'Integration with Booking Software'
    );
    expect(integrationHeader).toBeInTheDocument();

    const redirectHeader = await screen.findByText('Redirection');
    expect(redirectHeader).toBeInTheDocument();

    const notificationHeader = await screen.findByText('Notifications');
    expect(notificationHeader).toBeInTheDocument();

    const redirectLabel = await screen.findByText(
      'Do you want to send a customer to another page after they complete the Form?'
    );
    expect(redirectLabel).toBeInTheDocument();

    const redirectRadio = await screen.findByLabelText('Yes, redirect them');
    expect(redirectRadio).toBeInTheDocument();

    const noRedirectRadio = await screen.findByLabelText(
      'No, do not send them to another page'
    );
    expect(noRedirectRadio).toBeInTheDocument();

    const messageLabel = await screen.findByText(
      'What message would you like to show?'
    );
    expect(messageLabel).toBeInTheDocument();

    const notificationLabel = await screen.findByText(
      'Send a notification to the email(s) below every time a contact fills out this form'
    );
    expect(notificationLabel).toBeInTheDocument();

    const [messageInput] = await screen.findAllByPlaceholderText(
      'You have successfully completed this form!'
    );
    expect(messageInput).toBeInTheDocument();

    const [notificationEmailInput] =
      await screen.findAllByPlaceholderText('Email');
    expect(notificationEmailInput).toBeInTheDocument();

    const [notificationSaveButton] = await screen.findAllByText('Save');
    expect(notificationSaveButton).toBeInTheDocument();

    const [, redirectSaveButton] = await screen.findAllByText('Save');
    expect(redirectSaveButton).toBeInTheDocument();

    const [, , syncSaveButton] = await screen.findAllByText('Save');
    expect(syncSaveButton).toBeInTheDocument();

    const notificationEmailSubText = await screen.findByText(
      'Separate multiple emails using commas.'
    );
    expect(notificationEmailSubText).toBeInTheDocument();
  });
  it('Renders properly with user inputs, redirect (URL), mariana', async () => {
    const newProps = Object.assign({}, advancedFormFieldProps);
    newProps.form.settings.fields = [
      'first_name',
      'last_name',
      'phone',
      'address',
      'emg_contact',
      'referral_source',
    ];
    newProps.form.settings.redirect = {
      active: true,
      message: 'You have successfully completed your form!',
      url: null,
      type: 'url',
    };

    render(FormAdvanced, {
      ...mocksOpts,
      propsData: newProps,
    });

    const redirectRadio = await screen.findByLabelText('Yes, redirect them');
    expect(redirectRadio).toBeInTheDocument();
    const noRedirectRadio = await screen.findByLabelText(
      'No, do not send them to another page'
    );
    expect(noRedirectRadio).toBeInTheDocument();

    const redirectSelect = await screen.findByPlaceholderText('Redirect To');
    expect(redirectSelect).toBeInTheDocument();

    const urlLabel = await screen.findByText('What is the URL of the webpage?');
    expect(urlLabel).toBeInTheDocument();
  });

  it('Renders properly with user inputs, redirect (PDF), mariana', async () => {
    const newProps = Object.assign({}, advancedFormFieldProps);
    newProps.form.settings.fields = [
      'first_name',
      'last_name',
      'phone',
      'address',
      'emg_contact',
      'referral_source',
    ];
    newProps.form.settings.redirect = {
      active: true,
      message: 'You have successfully completed your form!',
      url: null,
      type: 'pdf',
    };

    render(FormAdvanced, {
      ...mocksOpts,
      propsData: newProps,
    });

    const redirectRadio = await screen.findByLabelText('Yes, redirect them');
    expect(redirectRadio).toBeInTheDocument();
    const noRedirectRadio = await screen.findByLabelText(
      'No, do not send them to another page'
    );
    expect(noRedirectRadio).toBeInTheDocument();

    const redirectSelect = await screen.findByPlaceholderText('Redirect To');
    expect(redirectSelect).toBeInTheDocument();

    const pdfUploadLabel = await screen.findByText(
      'Upload your PDF File below'
    );
    expect(pdfUploadLabel).toBeInTheDocument();
  });
  it('Renders properly with user inputs, notifications , mariana', async () => {
    const newProps = Object.assign({}, advancedFormFieldProps);
    newProps.form.settings.fields = [
      'first_name',
      'last_name',
      'phone',
      'address',
      'emg_contact',
      'referral_source',
    ];

    render(FormAdvanced, {
      ...mocksOpts,
      propsData: newProps,
    });

    const redirectRadio = await screen.findByLabelText(
      'No, do not send them to another page'
    );
    expect(redirectRadio).toBeInTheDocument();
    fireEvent.click(redirectRadio);

    const [emailInput] = await screen.findAllByPlaceholderText('Email');
    expect(emailInput).toBeInTheDocument();

    const [messageInput] = await screen.findAllByPlaceholderText(
      'You have successfully completed this form!'
    );
    expect(messageInput).toBeInTheDocument();
  });
  it('Renders properly with user inputs, auto account creation , mariana', async () => {
    const newProps = Object.assign({}, advancedFormFieldProps);
    newProps.form.settings.fields = [
      {
        order: 1,
        id: 'first_name',
        label: 'First Name',
        include: true,
        type: 'text',
        required: true,
      },
      {
        order: 2,
        id: 'last_name',
        label: 'Last Name',
        include: true,
        type: 'text',
        required: true,
      },
      {
        order: 3,
        id: 'email',
        label: 'Email Address',
        include: true,
        type: 'email',
        required: true,
      },
      {
        order: 4,
        id: 'phone',
        label: 'Phone Number',
        include: true,
        type: 'tel',
        required: true,
      },
      {
        order: 5,
        id: 'password',
        label: 'Password',
        include: false,
        type: 'password',
        required: false,
      },
      {
        order: 6,
        id: 'address_1',
        label: 'Address 1',
        include: true,
        type: 'text',
        required: false,
      },
      {
        order: 7,
        id: 'address_2',
        label: 'Address 2',
        include: true,
        type: 'text',
        required: false,
      },
      {
        order: 8,
        id: 'city',
        label: 'City',
        include: true,
        type: 'text',
        required: false,
      },
      {
        order: 9,
        id: 'state',
        label: 'State',
        include: true,
        type: 'text',
        required: false,
      },
      {
        order: 10,
        id: 'zipcode',
        label: 'Zipcode / Postal Code',
        include: true,
        type: 'text',
        required: false,
      },
      {
        order: 11,
        id: 'country',
        label: 'Country',
        include: true,
        type: 'dropdown',
        required: false,
      },
      {
        order: 12,
        id: 'birthday',
        label: 'Birthday',
        include: true,
        type: 'birthday',
        required: false,
      },
      {
        order: 13,
        id: 'emg_email',
        label: 'Emergency Contact Email',
        include: false,
        type: 'email',
        required: false,
      },
      {
        order: 14,
        id: 'emg_name',
        label: 'Emergency Contact Name',
        include: false,
        type: 'text',
        required: false,
      },
      {
        order: 15,
        id: 'emg_phone',
        label: 'Emergency Contact Phone',
        include: false,
        type: 'tel',
        required: false,
      },
      {
        order: 16,
        id: 'emg_relationship',
        label: 'Emergency Contact Relationship',
        include: false,
        type: 'text',
        required: false,
      },
      {
        order: 17,
        id: 'referral_source',
        label: 'Referral Source',
        include: false,
        type: 'text',
        required: false,
      },
      {
        order: 18,
        id: 'home_location',
        label: 'Home Location',
        include: false,
        type: 'dropdown',
        required: false,
        options: [{ label: 'East Hampton', id: 48720 }],
      },
      {
        order: 19,
        id: 'mt_opt_in_sms',
        label: 'SMS Notifications',
        include: true,
        type: 'multi',
        required: false,
        options: [
          {
            label:
              'By selecting this option, you agree to receive marketing communications via sms',
          },
        ],
      },
      {
        order: 20,
        id: 'mt_opt_in_email',
        label: 'Email Notifications',
        include: true,
        type: 'multi',
        required: false,
        options: [
          {
            label:
              'By selecting this option, you agree to receive marketing communications via email',
          },
        ],
      },
      {
        order: 21,
        id: 'mt_terms_and_service',
        label: 'Terms and Conditions',
        options: [
          {
            label:
              'I agree to electronically signing the Terms of Service and Privacy Policy.',
            value: 1,
            terms_of_service_url: '',
            privacy_policy_url: '',
          },
        ],
        include: true,
        type: 'multi',
        required: true,
      },
    ];
    newProps.apiUrl = 'http://api.staging.brndbot.net/api/';
    const wrapper = mount(FormAdvanced, {
      ...mocksOpts,
      mariana_tek_advanced_settings_fields: [
        {
          order: 1,
          id: 'first_name',
          label: 'First Name',
          include: true,
          type: 'text',
          required: true,
        },
        {
          order: 2,
          id: 'last_name',
          label: 'Last Name',
          include: true,
          type: 'text',
          required: true,
        },
        {
          order: 3,
          id: 'email',
          label: 'Email Address',
          include: true,
          type: 'email',
          required: true,
        },
        {
          order: 4,
          id: 'phone',
          label: 'Phone Number',
          include: true,
          type: 'tel',
          required: true,
        },
        {
          order: 5,
          id: 'password',
          label: 'Password',
          include: false,
          type: 'password',
          required: false,
        },
        {
          order: 6,
          id: 'address_1',
          label: 'Address 1',
          include: true,
          type: 'text',
          required: false,
        },
        {
          order: 7,
          id: 'address_2',
          label: 'Address 2',
          include: true,
          type: 'text',
          required: false,
        },
        {
          order: 8,
          id: 'city',
          label: 'City',
          include: true,
          type: 'text',
          required: false,
        },
        {
          order: 9,
          id: 'state',
          label: 'State',
          include: true,
          type: 'text',
          required: false,
        },
        {
          order: 10,
          id: 'zipcode',
          label: 'Zipcode / Postal Code',
          include: true,
          type: 'text',
          required: false,
        },
        {
          order: 11,
          id: 'country',
          label: 'Country',
          include: true,
          type: 'dropdown',
          required: false,
        },
        {
          order: 12,
          id: 'birthday',
          label: 'Birthday',
          include: true,
          type: 'birthday',
          required: false,
        },
        {
          order: 13,
          id: 'emg_email',
          label: 'Emergency Contact Email',
          include: false,
          type: 'email',
          required: false,
        },
        {
          order: 14,
          id: 'emg_name',
          label: 'Emergency Contact Name',
          include: false,
          type: 'text',
          required: false,
        },
        {
          order: 15,
          id: 'emg_phone',
          label: 'Emergency Contact Phone',
          include: false,
          type: 'tel',
          required: false,
        },
        {
          order: 16,
          id: 'emg_relationship',
          label: 'Emergency Contact Relationship',
          include: false,
          type: 'text',
          required: false,
        },
        {
          order: 17,
          id: 'referral_source',
          label: 'Referral Source',
          include: false,
          type: 'text',
          required: false,
        },
        {
          order: 18,
          id: 'home_location',
          label: 'Home Location',
          include: false,
          type: 'dropdown',
          required: false,
          options: [{ label: 'East Hampton', id: 48720 }],
        },
        {
          order: 19,
          id: 'mt_opt_in_sms',
          label: 'SMS Notifications',
          include: true,
          type: 'multi',
          required: false,
          options: [
            {
              label:
                'By selecting this option, you agree to receive marketing communications via sms',
            },
          ],
        },
        {
          order: 20,
          id: 'mt_opt_in_email',
          label: 'Email Notifications',
          include: true,
          type: 'multi',
          required: false,
          options: [
            {
              label:
                'By selecting this option, you agree to receive marketing communications via email',
            },
          ],
        },
        {
          order: 21,
          id: 'mt_terms_and_service',
          label: 'Terms and Conditions',
          options: [
            {
              label:
                'I agree to electronically signing the Terms of Service and Privacy Policy.',
              value: 1,
              terms_of_service_url: '',
              privacy_policy_url: '',
            },
          ],
          include: true,
          type: 'multi',
          required: true,
        },
      ],
      propsData: newProps,
    });

    // check active defaults to false and set account creation to active
    expect(wrapper.vm.sync.active).toBe(false);

    // // check defualt home location is false by default and set default location
    expect(wrapper.vm.sync.home_location.default).toBe(false);
    expect(
      wrapper.find('[data-test-default-home-location-label]').exists()
    ).toBe(false);

    // Set a default home location
    await wrapper.setData({
      autoAccountCreationLocations: [
        {
          name: 'pig pilates',
          id: 4237,
        },
        {
          name: 'chicken yoga',
          id: 666,
        },
      ],
    });
  });

  it('vendor integration toggle is disabled if form is locked', async () => {
    const props = Object.assign({}, advancedFormFieldProps);
    props.form.settings.fields = [
      'first_name',
      'last_name',
      'phone',
      'address',
      'emg_contact',
      'referral_source',
    ];
    props.form.access = 'READ_ONLY';

    mocksOpts.mocks.$store.getters.currentUserActiveVendor = 'mindbody';

    const wrapper = mount(FormAdvanced, {
      ...mocksOpts,
      propsData: props,
    });

    const vendorSyncToggle = wrapper.find(
      '[data-test-vendor-sync-toggle-radio]'
    );
    expect(getWrapperProps(vendorSyncToggle).disabled).toBeTruthy();
  });

  it('disables all form controls when form is archived', async () => {
    const archivedFormProps = {
      form: {
        ...advancedFormFieldProps.form,
        deleted_at: '2024-11-22T09:09:11.680Z',
      },
    };

    const wrapper = mount(FormAdvanced, {
      ...mocksOpts,
      propsData: archivedFormProps,
    });

    await nextTick();

    expect(wrapper.vm.isFormDisabled).toBe(true);
  });

  it('returns true for isFormDisabled when form has deleted_at', async () => {
    const archivedFormProps = {
      form: {
        ...advancedFormFieldProps.form,
        access: 'STANDARD',
        deleted_at: '2024-11-22T09:09:11.680Z',
      },
    };

    const wrapper = mount(FormAdvanced, {
      ...mocksOpts,
      propsData: archivedFormProps,
    });

    expect(wrapper.vm.isFormDisabled).toBe(true);
  });

  describe('showMTAdvancedOptions (BTQ2-149)', () => {
    const originalApiUrl = enviromentVariables.apiUrl;

    afterEach(() => {
      enviromentVariables.apiUrl = originalApiUrl;
    });

    // Legacy MT form (has a home_location field) so isFormLegacyMT is truthy.
    const mtLegacyFormProps = () => ({
      form: {
        ...advancedFormFieldProps.form,
        fields: [
          ...advancedFormFieldProps.form.fields,
          {
            order: 99,
            id: 'home_location',
            label: 'Home Location',
            include: true,
            type: 'text',
            required: false,
          },
        ],
      },
    });

    it('uses the URL-aware context account vendor and coerces the string route account id for the allowlist', () => {
      // In production the gate depends on the testing-account allowlist, not the
      // staging shortcut, so the numeric coercion of accountContextId matters.
      enviromentVariables.apiUrl = 'production';
      mocksOpts.mocks.$store.getters.contextAccount = {
        active_vendors: ['marianatek'],
      };
      // accountContextId returns the route account id as a string when
      // multi-account is on; 2868 is the numeric testing account.
      mocksOpts.mocks.$store.getters.accountContextId = '2868';

      const wrapper = mount(FormAdvanced, {
        ...mocksOpts,
        propsData: mtLegacyFormProps(),
      });

      expect(wrapper.vm.showMTAdvancedOptions).toBeTruthy();
    });

    it('is false when the route account id is not in the testing allowlist', () => {
      enviromentVariables.apiUrl = 'production';
      mocksOpts.mocks.$store.getters.contextAccount = {
        active_vendors: ['marianatek'],
      };
      mocksOpts.mocks.$store.getters.accountContextId = '999';

      const wrapper = mount(FormAdvanced, {
        ...mocksOpts,
        propsData: mtLegacyFormProps(),
      });

      expect(wrapper.vm.showMTAdvancedOptions).toBe(false);
    });

    it('is false when the context account vendor is not marianatek even if the session vendor is', () => {
      enviromentVariables.apiUrl = 'production';
      mocksOpts.mocks.$store.getters.contextAccount = {
        active_vendors: ['mindbody'],
      };
      mocksOpts.mocks.$store.getters.currentUserActiveVendor = 'marianatek';
      mocksOpts.mocks.$store.getters.accountContextId = '2868';

      const wrapper = mount(FormAdvanced, {
        ...mocksOpts,
        propsData: mtLegacyFormProps(),
      });

      expect(wrapper.vm.showMTAdvancedOptions).toBe(false);
    });
  });
});
