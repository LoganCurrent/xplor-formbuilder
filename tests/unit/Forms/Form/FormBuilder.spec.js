import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import FormBuilder from '@/components/Forms/Form/FormBuilder.vue';
import StandardField from '@/components/Forms/Form/Fields/StandardField.vue';
import { createDefaultMocks, getWrapperProps } from 'tests/test-helpers';
import { nextTick } from 'vue';
jest.mock('@/utils/vue3-upgrade', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useRoute: () => ({ path: '', query: {} }),
  deleteReactive: (obj, key) => {
    if (Array.isArray(obj)) {
      obj.splice(key, 1);
    } else {
      delete obj[key];
    }
  },
}));

jest.mock('@/api', () => ({
  updateForm: jest.fn().mockReturnValue(Promise.resolve(true)),
}));

describe('FormBuilder.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  it('Renders properly from default state, mariana vendor (mount)', async () => {
    const newProps = {};
    newProps.form = {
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
          vendor: 'marianatek',
        },
        template: {
          btn_color: '',
          btn_text: 'Submit',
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
          index: 0,
        },
        {
          order: 1000,
          id: 'opt_in_email',
          label: 'Email Marketing Consent Checkbox',
          group: 'optin',
          include: true,
          type: 'checkbox',
          required: false,
          options: [{ label: 'hello there' }],
          index: 21,
        },
        {
          order: 1001,
          id: 'opt_in_sms',
          label: 'Text Marketing Consent Checkbox',
          group: 'optin',
          include: true,
          type: 'checkbox',
          required: false,
          options: [
            {
              label:
                'By selecting this option, you agree to receive marketing communications via text messages',
            },
          ],
          index: 22,
        },
        {
          order: 1111,
          id: 'utm_campaign',
          label: 'UTM Campaign',
          include: false,
          type: 'text',
          required: false,
          index: 23,
          options: [{ url: 'hi' }],
        },
        {
          order: 1112,
          id: 'utm_medium',
          label: 'UTM Medium',
          include: false,
          type: 'text',
          required: false,
          index: 24,
          options: [{ url: 'heelo' }],
        },
        {
          order: 1113,
          id: 'utm_source',
          label: 'UTM Source',
          include: false,
          type: 'text',
          required: false,
          index: 25,
          options: [{ url: 'goodbye' }],
        },
      ],
      opt_in_settings: {
        text: '',
        email: '',
      },
    };

    mocksOpts.mocks.$store.state.user.current_account.active_vendors = [
      'marianatek',
    ];
    mocksOpts.mocks.$store.getters.currentUserActiveVendor = 'marianatek';

    // Vue 3 shallowMount stubs omit default slot content for BbCard/BBForm/global
    // Apollo* components, so data-test nodes inside those wrappers never appear. Full
    // mount matches the browser and the other FormBuilder tests in this file.
    const wrapper = mount(FormBuilder, {
      ...mocksOpts,
      propsData: newProps,
    });

    expect(wrapper.find('[data-test-header]').text()).toBe('Form Builder');
    expect(wrapper.find('[data-test-standard-question-header]').text()).toBe(
      'Standard Questions'
    );
    expect(wrapper.find('[data-test-custom-question-header]').text()).toBe(
      'Custom Questions'
    );

    expect(wrapper.find('[data-test-call-to-action-header]').text()).toBe(
      'Call to Action Design'
    );
    const firstStandardField = wrapper.findAllComponents(StandardField).at(0);
    expect(firstStandardField.props('fieldIndex')).toBe(0);
    expect(firstStandardField.props('fieldName')).toBe('first_name');
    expect(firstStandardField.props('include')).toBe(true);
    expect(firstStandardField.props('placeholder')).toBe('First Name');
    expect(
      wrapper.find('[data-test-standard-question-field="first_name"]').exists()
    ).toBe(true);
    // expect(wrapper.find('[data-test-address-label]').exists()).toBe(true);

    expect(wrapper.find('[data-test-add-custom-question-button]').text()).toBe(
      'Add a Custom Question to this Form'
    );
    expect(wrapper.find('[data-test-call-to-action-save]').text()).toBe('Save');

    expect(
      wrapper.find('[data-test-call-to-action-button-color-label]').text()
    ).toBe('Button Color');
    expect(
      wrapper.find('[data-test-call-to-action-submit-button-label]').text()
    ).toBe('Button Text');
    expect(
      wrapper.find('[data-test-call-to-action-submit-button-text]').exists()
    ).toBe(true);
    expect(
      wrapper.find('[data-test-call-to-action-color-picker]').exists()
    ).toBe(true);
  });
  it('Renders properly from default state, mindbody as vendor mount', async () => {
    const newProps = {};
    newProps.form = {
      settings: {
        sync: {
          active: true,
          fields: [
            'first_name',
            'last_name',
            'phone',
            'address',
            'emg_contact',
            'referral_source',
          ],
          vendor: 'mindbody',
        },
        template: {
          btn_color: '',
          btn_text: 'Submit',
        },
      },
      fields: [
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
          order: 1000,
          id: 'opt_in_email',
          label: 'Email Marketing Consent Checkbox',
          group: 'optin',
          include: true,
          type: 'checkbox',
          required: false,
          options: [{ label: 'hello there' }],
          index: 21,
        },
        {
          order: 1001,
          id: 'opt_in_sms',
          label: 'Text Marketing Consent Checkbox',
          group: 'optin',
          include: true,
          type: 'checkbox',
          required: false,
          options: [
            {
              label:
                'By selecting this option, you agree to receive marketing communications via text messages',
            },
          ],
          index: 22,
        },
        {
          order: 1111,
          id: 'utm_campaign',
          label: 'UTM Campaign',
          include: false,
          type: 'text',
          required: false,
          index: 23,
          options: [{ url: 'hi' }],
        },
        {
          order: 1112,
          id: 'utm_medium',
          label: 'UTM Medium',
          include: false,
          type: 'text',
          required: false,
          index: 24,
          options: [{ url: 'heelo' }],
        },
        {
          order: 1113,
          id: 'utm_source',
          label: 'UTM Source',
          include: false,
          type: 'text',
          required: false,
          index: 25,
          options: [{ url: 'goodbye' }],
        },
      ],
    };
    mocksOpts.mocks.$store.state.user.current_account.active_vendors = [
      'mindbody',
    ];
    mocksOpts.mocks.$store.getters.currentUserActiveVendor = 'mindbody';

    const wrapper = mount(FormBuilder, {
      ...mocksOpts,
      propsData: newProps,
    });

    await flushPromises();
    expect(
      wrapper.find('[data-test-mindbody-emergency-contact-label]').text()
    ).toBe('Emergency Contact');
    expect(
      wrapper
        .find('[data-test-mindbody-emergency-contact-question-container]')
        .exists()
    ).toBe(true);
    expect(wrapper.find('[data-test-referral-placeholder]').text()).toBe(
      'Referral Source'
    );
    expect(
      wrapper
        .find(
          '[data-test-emergency-contact-question-mindbody-vendor-field="emg_email"]'
        )
        .exists()
    ).toBe(true);
    expect(
      wrapper
        .find(
          '[data-test-emergency-contact-question-mindbody-vendor-field="emg_name"]'
        )
        .exists()
    ).toBe(true);
    expect(
      wrapper
        .find(
          '[data-test-emergency-contact-question-mindbody-vendor-field="emg_phone"]'
        )
        .exists()
    ).toBe(true);
    expect(
      wrapper
        .find(
          '[data-test-emergency-contact-question-mindbody-vendor-field="emg_relationship"]'
        )
        .exists()
    ).toBe(true);
  });
  it('Renders properly with user input, creating child component field', async () => {
    const newProps = {};
    newProps.form = {
      settings: {
        sync: {
          active: true,
          fields: [
            'first_name',
            'last_name',
            'phone',
            'address',
            'emg_contact',
            'referral_source',
          ],
          vendor: 'mindbody',
        },
        template: {
          btn_color: '',
          btn_text: 'Submit',
        },
      },
      fields: [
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
          order: 1000,
          id: 'opt_in_email',
          label: 'Email Marketing Consent Checkbox',
          group: 'optin',
          include: true,
          type: 'checkbox',
          required: false,
          options: [{ label: 'hello there' }],
          index: 21,
        },
        {
          order: 1001,
          id: 'opt_in_sms',
          label: 'Text Marketing Consent Checkbox',
          group: 'optin',
          include: true,
          type: 'checkbox',
          required: false,
          options: [
            {
              label:
                'By selecting this option, you agree to receive marketing communications via text messages',
            },
          ],
          index: 22,
        },
        {
          order: 1111,
          id: 'utm_campaign',
          label: 'UTM Campaign',
          include: false,
          type: 'text',
          required: false,
          index: 23,
          options: [{ url: 'hi' }],
        },
        {
          order: 1112,
          id: 'utm_medium',
          label: 'UTM Medium',
          include: false,
          type: 'text',
          required: false,
          index: 24,
          options: [{ url: 'heelo' }],
        },
        {
          order: 1113,
          id: 'utm_source',
          label: 'UTM Source',
          include: false,
          type: 'text',
          required: false,
          index: 25,
          options: [{ url: 'goodbye' }],
        },
      ],
    };

    mocksOpts.mocks.$store.state.user.current_account.active_vendors = [
      'mindbody',
    ];
    mocksOpts.mocks.$store.getters.currentUserActiveVendor = 'mindbody';

    const wrapper = mount(FormBuilder, {
      ...mocksOpts,
      propsData: newProps,
    });
    // add new custom question
    const addCustomQuestionButton = wrapper.find(
      '[data-test-add-custom-question-button]'
    );
    await addCustomQuestionButton.trigger('click');
    expect(wrapper.find('[data-test-add-custom-question-option-header]'));
    const addDropdownButton = wrapper.find(
      '[data-test-add-custom-question-option-dropdown-button]'
    );
    await addDropdownButton.trigger('click');
    // cancel Child component
    expect(wrapper.find('[data-test-main-header]').text()).toBe(
      'Build your dropdown based question'
    );
    const cancelCustomDropdownwrapper = wrapper.find(
      '[data-test-cancel-button]'
    );
    await cancelCustomDropdownwrapper.trigger('click');

    expect(wrapper.find('[data-test-add-custom-question-option-header]'));
  });
  it('Renders properly with user input , Call to action ', async () => {
    const newProps = {};
    newProps.form = {
      settings: {
        sync: {
          active: true,
          fields: [
            'first_name',
            'last_name',
            'phone',
            'address',
            'emg_contact',
            'referral_source',
          ],
          vendor: 'mindbody',
        },
        template: {
          btn_color: '',
          btn_text: 'Submit',
        },
      },
      fields: [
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
          order: 1000,
          id: 'opt_in_email',
          label: 'Email Marketing Consent Checkbox',
          group: 'optin',
          include: true,
          type: 'checkbox',
          required: false,
          options: [{ label: 'hello there' }],
          index: 21,
        },
        {
          order: 1001,
          id: 'opt_in_sms',
          label: 'Text Marketing Consent Checkbox',
          group: 'optin',
          include: true,
          type: 'checkbox',
          required: false,
          options: [
            {
              label:
                'By selecting this option, you agree to receive marketing communications via text messages',
            },
          ],
          index: 22,
        },
        {
          order: 1111,
          id: 'utm_campaign',
          label: 'UTM Campaign',
          include: false,
          type: 'text',
          required: false,
          index: 23,
          options: [{ url: 'hi' }],
        },
        {
          order: 1112,
          id: 'utm_medium',
          label: 'UTM Medium',
          include: false,
          type: 'text',
          required: false,
          index: 24,
          options: [{ url: 'heelo' }],
        },
        {
          order: 1113,
          id: 'utm_source',
          label: 'UTM Source',
          include: false,
          type: 'text',
          required: false,
          index: 25,
          options: [{ url: 'goodbye' }],
        },
      ],
    };
    mocksOpts.mocks.$store.state.user.current_account.active_vendors = [
      'marianatek',
    ];
    mocksOpts.mocks.$store.getters.currentUserActiveVendor = 'marianatek';

    const wrapper = mount(FormBuilder, {
      ...mocksOpts,
      propsData: newProps,
    });

    // Set call to action button color (ApolloInputColor listens for xpl-input valueChange)
    const colorPicker = wrapper.find('[data-test-call-to-action-color-picker]');
    const xplInput = colorPicker.element;
    xplInput.dispatchEvent(
      new CustomEvent('valueChange', { detail: '#FF35FF' })
    );
    await nextTick();
    expect(wrapper.vm.template.btn_color).toBe('#FF35FF');
  });
  it('Renders properly from with auto account creation settings fields, no default location, mariana as vendor mount', async () => {
    const newProps = {};
    newProps.form = {
      settings: {
        sync: {
          active: true,
          fields: [
            'first_name',
            'last_name',
            'email',
            'waiver_signed',
            'home_location',
            'opt_in_email',
            'opt_in_sms',
          ],
          vendor: 'marianatek',
          home_location: {
            default: false,
            default_location_id: 48060,
            options: [
              { id: 48717, name: 'Chelsea' },
              { id: 48718, name: 'Upper East Side' },
              { id: 48719, name: 'Tribeca (With Dings)' },
              { id: 48721, name: 'Williamsburg' },
              { id: 48722, name: 'Midtown' },
            ],
          },
        },
        template: {
          btn_color: '',
          btn_text: 'Submit',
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
          index: 0,
        },
        {
          order: 2,
          id: 'home_location',
          label: 'Home Location',
          include: true,
          type: 'dropdown',
          required: true,
          index: 1,
        },
        {
          order: 3,
          id: 'waiver_signed',
          type: 'checkbox',
          label: 'Waiver Signed',
          required: true,
          include: true,
          index: 2,
        },
        {
          order: 4,
          id: 'mt_opt_in_email',
          type: 'multi',
          options: [
            {
              label:
                'By selecting this option, you agree to receive marketing communications via email',
            },
          ],
          label: 'Email Notification',
          required: true,
          include: true,
          index: 3,
        },
        {
          order: 5,
          id: 'mt_opt_in_sms',
          type: 'multi',
          label: 'SMS Notification',
          required: true,
          include: true,
          index: 4,
          options: [
            {
              label:
                'By selecting this option, you agree to receive marketing communications via sms',
            },
          ],
        },
        {
          order: 1000,
          id: 'opt_in_email',
          label: 'Email Marketing Consent Checkbox',
          group: 'optin',
          include: true,
          type: 'checkbox',
          required: false,
          options: [{ label: 'hello there' }],
          index: 21,
        },
        {
          order: 1001,
          id: 'opt_in_sms',
          label: 'Text Marketing Consent Checkbox',
          group: 'optin',
          include: true,
          type: 'checkbox',
          required: false,
          options: [
            {
              label:
                'By selecting this option, you agree to receive marketing communications via text messages',
            },
          ],
          index: 22,
        },
        {
          order: 1111,
          id: 'utm_campaign',
          label: 'UTM Campaign',
          include: false,
          type: 'text',
          required: false,
          index: 23,
          options: [{ url: 'hi' }],
        },
        {
          order: 1112,
          id: 'utm_medium',
          label: 'UTM Medium',
          include: false,
          type: 'text',
          required: false,
          index: 24,
          options: [{ url: 'heelo' }],
        },
        {
          order: 1113,
          id: 'utm_source',
          label: 'UTM Source',
          include: false,
          type: 'text',
          required: false,
          index: 25,
          options: [{ url: 'goodbye' }],
        },
      ],
    };
    mocksOpts.mocks.$store.state.user.current_account.active_vendors = [
      'marianatek',
    ];
    mocksOpts.mocks.$store.getters.currentUserActiveVendor = 'marianatek';

    const wrapper = mount(FormBuilder, {
      ...mocksOpts,
      propsData: newProps,
    });

    await flushPromises();
    expect(wrapper.find('[data-test-field-placeholder-waiver]').text()).toBe(
      'Waiver Signed'
    );
    expect(wrapper.find('[data-test-opt-in-email]').exists()).toBe(true);
    expect(wrapper.find('[data-test-opt-in-sms]').exists()).toBe(true);
    expect(wrapper.find('[data-test-field-tooltip-opt-in]').exists()).toBe(
      true
    );
  });
  it('Renders properly from with auto account creation settings fields, with a default location, mariana as vendor mount', async () => {
    const newProps = {};
    newProps.form = {
      settings: {
        sync: {
          active: true,
          fields: [
            'first_name',
            'last_name',
            'email',
            'waiver_signed',
            'home_location',
            'mt_opt_in_email',
            'mt_opt_in_sms',
          ],
          vendor: 'mariana',
          home_location: {
            default: true,
            default_location_id: 48060,
            options: [
              { id: 48717, name: 'Chelsea' },
              { id: 48718, name: 'Upper East Side' },
              { id: 48719, name: 'Tribeca (With Dings)' },
              { id: 48721, name: 'Williamsburg' },
              { id: 48722, name: 'Midtown' },
            ],
          },
        },
        template: {
          btn_color: '',
          btn_text: 'Submit',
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
          index: 0,
        },
        {
          order: 2,
          id: 'home_location',
          label: 'Home Location',
          include: true,
          type: 'dropdown',
          required: true,
          index: 1,
        },
        {
          order: 3,
          id: 'waiver_signed',
          type: 'checkbox',
          label: 'Waiver Signed',
          required: true,
          include: true,
          index: 2,
        },
        {
          order: 4,
          id: 'mt_opt_in_email',
          type: 'multi',
          label: 'Email Notification',
          required: true,
          include: true,
          index: 3,
          options: [
            {
              label:
                'By selecting this option, you agree to receive marketing communications via email',
            },
          ],
        },
        {
          order: 5,
          id: 'mt_opt_in_sms',
          type: 'multi',
          label: 'SMS Notification',
          required: true,
          include: true,
          index: 4,
          options: [
            {
              label:
                'By selecting this option, you agree to receive marketing communications via sms',
            },
          ],
        },
        {
          order: 1000,
          id: 'opt_in_email',
          label: 'Email Marketing Consent Checkbox',
          group: 'optin',
          include: true,
          type: 'checkbox',
          required: false,
          options: [{ label: 'hello there' }],
          index: 21,
        },
        {
          order: 1001,
          id: 'opt_in_sms',
          label: 'Text Marketing Consent Checkbox',
          group: 'optin',
          include: true,
          type: 'checkbox',
          required: false,
          options: [
            {
              label:
                'By selecting this option, you agree to receive marketing communications via text messages',
            },
          ],
          index: 22,
        },
        {
          order: 1111,
          id: 'utm_campaign',
          label: 'UTM Campaign',
          include: false,
          type: 'text',
          required: false,
          index: 23,
          options: [{ url: 'hi' }],
        },
        {
          order: 1112,
          id: 'utm_medium',
          label: 'UTM Medium',
          include: false,
          type: 'text',
          required: false,
          index: 24,
          options: [{ url: 'heelo' }],
        },
        {
          order: 1113,
          id: 'utm_source',
          label: 'UTM Source',
          include: false,
          type: 'text',
          required: false,
          index: 25,
          options: [{ url: 'goodbye' }],
        },
      ],
    };
    mocksOpts.mocks.$store.state.user.current_account.active_vendors = [
      'marianatek',
    ];
    mocksOpts.mocks.$store.getters.currentUserActiveVendor = 'marianatek';

    const wrapper = mount(FormBuilder, {
      ...mocksOpts,
      propsData: newProps,
    });

    await flushPromises();
    expect(wrapper.find('[data-test-field-placeholder-waiver]').exists()).toBe(
      true
    );
    expect(
      wrapper.find('[data-test-field-placeholder-home-location]').exists()
    ).toBe(false);
    expect(wrapper.find('[data-test-opt-in-email]').exists()).toBe(true);
    expect(wrapper.find('[data-test-opt-in-sms]').exists()).toBe(true);
    expect(wrapper.find('[data-test-field-tooltip-opt-in]').exists()).toBe(
      true
    );
  });

  it('Enables the opt in sms and email fields only when the sync is not active', async () => {
    const props = {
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
          },
          template: {
            btn_color: '',
            btn_text: 'Submit',
          },
        },
        fields: [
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
            order: 1000,
            id: 'opt_in_email',
            label: 'Email Marketing Consent Checkbox',
            group: 'optin',
            include: true,
            type: 'checkbox',
            required: false,
            options: [{ label: 'hello there' }],
            index: 21,
          },
          {
            order: 1001,
            id: 'opt_in_sms',
            label: 'Text Marketing Consent Checkbox',
            group: 'optin',
            include: true,
            type: 'checkbox',
            required: false,
            options: [
              {
                label:
                  'By selecting this option, you agree to receive marketing communications via text messages',
              },
            ],
            index: 22,
          },
          {
            order: 1111,
            id: 'utm_campaign',
            label: 'UTM Campaign',
            include: false,
            type: 'text',
            required: false,
            index: 23,
            options: [{ url: 'hi' }],
          },
          {
            order: 1112,
            id: 'utm_medium',
            label: 'UTM Medium',
            include: false,
            type: 'text',
            required: false,
            index: 24,
            options: [{ url: 'heelo' }],
          },
          {
            order: 1113,
            id: 'utm_source',
            label: 'UTM Source',
            include: false,
            type: 'text',
            required: false,
            index: 25,
            options: [{ url: 'goodbye' }],
          },
        ],
      },
    };
    mocksOpts.mocks.$store.state.user.current_account.active_vendors = [
      'mindbody',
    ];
    mocksOpts.mocks.$store.getters.currentUserActiveVendor = 'mindbody';

    const wrapper = mount(FormBuilder, {
      ...mocksOpts,
      propsData: props,
    });
    expect(
      wrapper.find('[data-test-notifications-opt-in]').exists()
    ).toBeTruthy();
  });

  it('Hides the opt in sms and email fields only when the sync is active', async () => {
    const props = {
      form: {
        settings: {
          sync: {
            active: true,
            fields: [
              'first_name',
              'last_name',
              'phone',
              'address',
              'emg_contact',
              'referral_source',
            ],
            vendor: 'mindbody',
          },
          template: {
            btn_color: '',
            btn_text: 'Submit',
          },
        },
        fields: [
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
            order: 1000,
            id: 'opt_in_email',
            label: 'Email Marketing Consent Checkbox',
            group: 'optin',
            include: true,
            type: 'checkbox',
            required: false,
            options: [{ label: 'hello there' }],
            index: 21,
          },
          {
            order: 1001,
            id: 'opt_in_sms',
            label: 'Text Marketing Consent Checkbox',
            group: 'optin',
            include: true,
            type: 'checkbox',
            required: false,
            options: [
              {
                label:
                  'By selecting this option, you agree to receive marketing communications via text messages',
              },
            ],
            index: 22,
          },
          {
            order: 1111,
            id: 'utm_campaign',
            label: 'UTM Campaign',
            include: false,
            type: 'text',
            required: false,
            index: 23,
            options: [{ url: 'hi' }],
          },
          {
            order: 1112,
            id: 'utm_medium',
            label: 'UTM Medium',
            include: false,
            type: 'text',
            required: false,
            index: 24,
            options: [{ url: 'heelo' }],
          },
          {
            order: 1113,
            id: 'utm_source',
            label: 'UTM Source',
            include: false,
            type: 'text',
            required: false,
            index: 25,
            options: [{ url: 'goodbye' }],
          },
        ],
      },
    };
    mocksOpts.mocks.$store.state.user.current_account.active_vendors = [
      'mindbody',
    ];
    mocksOpts.mocks.$store.getters.currentUserActiveVendor = 'mindbody';

    const wrapper = mount(FormBuilder, {
      ...mocksOpts,
      propsData: props,
    });
    await flushPromises();
    expect(
      wrapper.find('[data-test-notifications-opt-in]').exists()
    ).toBeFalsy();
  });

  it('Modifications are disabled when the form is read only', async () => {
    const props = {
      form: {
        id: '123',
        access: 'READ_ONLY',
        settings: {
          sync: {
            active: true,
            vendor: 'marianatek',
          },
          template: {
            btn_color: '',
            btn_text: 'Submit',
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
            index: 0,
          },
          {
            order: 2,
            id: 'last_name',
            label: 'Last Name',
            include: true,
            type: 'text',
            required: true,
            index: 1,
          },
          {
            order: 3,
            id: 'email',
            label: 'Email Address',
            include: true,
            type: 'email',
            required: true,
            index: 2,
          },
          {
            order: 4,
            id: 'phone',
            label: 'Phone Number',
            include: true,
            type: 'tel',
            required: true,
            index: 3,
          },
          {
            order: 5,
            id: 'password',
            label: 'Password',
            include: false,
            type: 'password',
            required: false,
            index: 4,
          },
          {
            order: 6,
            id: 'address_1',
            label: 'Address 1',
            include: false,
            type: 'text',
            required: false,
            index: 5,
          },
          {
            order: 7,
            id: 'address_2',
            label: 'Address 2',
            include: false,
            type: 'text',
            required: false,
            index: 6,
          },
          {
            order: 8,
            id: 'city',
            label: 'City',
            include: false,
            type: 'text',
            required: false,
            index: 7,
          },
          {
            order: 9,
            id: 'state',
            label: 'State',
            include: false,
            type: 'text',
            required: false,
            index: 8,
          },
          {
            order: 10,
            id: 'zipcode',
            label: 'Zipcode \\/ Postal Code',
            include: false,
            type: 'text',
            required: false,
            index: 9,
          },
          {
            order: 11,
            id: 'country',
            label: 'Country',
            include: false,
            type: 'dropdown',
            required: false,
            index: 10,
          },
          {
            order: 12,
            id: 'birthday',
            label: 'Birthday',
            include: true,
            type: 'birthday',
            required: false,
            index: 11,
          },
          {
            order: 13,
            id: 'emg_email',
            label: 'Emergency Contact Email',
            include: false,
            type: 'email',
            required: false,
            index: 12,
          },
          {
            order: 14,
            id: 'emg_name',
            label: 'Emergency Contact Name',
            include: false,
            type: 'text',
            required: false,
            index: 13,
          },
          {
            order: 15,
            id: 'emg_phone',
            label: 'Emergency Contact Phone',
            include: false,
            type: 'tel',
            required: false,
            index: 14,
          },
          {
            order: 16,
            id: 'emg_relationship',
            label: 'Emergency Contact Relationship',
            include: false,
            type: 'text',
            required: false,
            index: 15,
          },
          {
            order: 17,
            id: 'referral_source',
            label: 'Referral Source',
            include: false,
            type: 'text',
            required: false,
            index: 16,
          },
          {
            order: 18,
            id: 'home_location',
            label: 'Home Location',
            include: false,
            type: 'dropdown',
            required: false,
            options: [],
            index: 17,
          },
          {
            order: 1002,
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
            index: 18,
          },
          {
            order: 1003,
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
            index: 19,
          },
          {
            order: 1004,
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
            index: 20,
          },
          {
            order: 27,
            id: 'custom_yo',
            type: 'multi',
            label: 'yo',
            required: true,
            include: true,
            options: [{ label: 'yo' }, { label: 'yoyo' }],
            index: 21,
          },
          {
            order: 1000,
            id: 'opt_in_email',
            label: 'Email Marketing Consent Checkbox',
            group: 'optin',
            include: false,
            type: 'checkbox',
            required: false,
            options: [
              {
                label:
                  'By selecting this option, you agree to receive marketing communications via email',
              },
            ],
            index: 22,
          },
          {
            order: 1001,
            id: 'opt_in_sms',
            label: 'Text Marketing Consent Checkbox',
            group: 'optin',
            include: false,
            type: 'checkbox',
            required: false,
            options: [
              {
                label:
                  'By selecting this option, you agree to receive marketing communications via sms',
              },
            ],
            index: 23,
          },
          {
            order: 1111,
            id: 'utm_campaign',
            label: 'UTM Campaign',
            include: true,
            type: 'text',
            required: false,
            index: 24,
            options: [{ url: '' }],
          },
          {
            order: 1112,
            id: 'utm_medium',
            label: 'UTM Medium',
            include: true,
            type: 'text',
            required: false,
            index: 25,
            options: [{ url: '' }],
          },
          {
            order: 1113,
            id: 'utm_source',
            label: 'UTM Source',
            include: true,
            type: 'text',
            required: false,
            index: 26,
            options: [{ url: '' }],
          },
        ],
      },
    };
    mocksOpts.mocks.$store.state.user.current_account.active_vendors = [
      'marianatek',
    ];
    mocksOpts.mocks.$store.getters.currentUserActiveVendor = 'marianatek';

    const wrapper = mount(FormBuilder, {
      ...mocksOpts,
      propsData: props,
    });
    const callToActionButton = wrapper.find('[data-test-call-to-action-save]');
    expect(getWrapperProps(callToActionButton).disabled).toBeTruthy();

    // modifications are disabled when the form is locked / read_onlt
    [
      'data-test-address-include-switch',
      'data-test-add-custom-question-button',
      'data-test-call-to-action-color-picker',
      'data-test-call-to-action-save',
    ].forEach((testLabel) => {
      const element = wrapper.find(`[${testLabel}]`);
      expect(getWrapperProps(element).disabled).toBeTruthy();
    });
  });

  it('returns true for isDisabled when form is archived', async () => {
    const wrapper = mount(FormBuilder, {
      ...mocksOpts,
      propsData: {
        form: {
          id: 1,
          uuid: '123',
          name: 'Archived Form',
          published: false,
          access: 'STANDARD',
          settings: {
            subdomain: 'test',
            vanity: 'test',
            sync: {
              active: true,
              fields: [],
              vendor: 'marianatek',
              home_location: {
                default: false,
                default_location_id: 48060,
              },
            },
            template: {
              btn_color: '',
              btn_text: 'Submit',
            },
          },
          fields: [],
          deleted_at: '2024-11-22T09:09:11.680Z',
        },
      },
    });

    await flushPromises();
    expect(wrapper.vm.isDisabled).toBe(true);
  });
});
