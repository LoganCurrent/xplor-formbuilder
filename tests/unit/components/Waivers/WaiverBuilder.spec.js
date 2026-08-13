import { mount, shallowMount } from '@vue/test-utils';
import WaiverBuilder from '@/components/Waivers/Waiver/WaiverBuilder.vue';
import StandardField from '@/components/Waivers/Waiver/Fields/StandardField.vue';
import VendorField from '@/components/Waivers/Waiver/Fields/VendorField.vue';
import { createDefaultMocks } from 'tests/test-helpers';

/**
 * Shallow mount: BbCard/BBForm need slots; BBFormItem is script-setup (no name) so a
 * template stub never matches — use real BBFormItem so nested labels render.
 */
const shallowSlotStubs = {
  BbCard: { template: '<div class="bb-card"><slot /></div>' },
  BBForm: { template: '<form><slot /></form>' },
  BBFormItem: false,
};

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

describe('FormBuilder.vue', () => {
  const formBuilderProps = {
    form: {
      settings: {},
      fields: [],
    },
    syncActive: false,
    addCustom: false,
    fieldType: null,
    editingField: null,
    template: {
      btn_color: '',
      btn_text: 'Submit',
    },
  };
  let mocksOpts;
  beforeEach(() => {
    mocksOpts = createDefaultMocks();
  });

  const renderWaiverBuilder = (propsData) => {
    return shallowMount(WaiverBuilder, {
      ...mocksOpts,
      propsData,
      global: {
        ...mocksOpts.global,
        stubs: shallowSlotStubs,
      },
    });
  };

  it('Renders properly from default state', async () => {
    mocksOpts.mocks.$store.state.user.current_account.active_vendors = [
      'marianatek',
    ];
    mocksOpts.mocks.$store.getters.currentUserActiveVendor = 'marianatek';

    // Full mount: shallow + nested script-setup stubs omit liability markup from wrapper.html().
    const wrapper = mount(WaiverBuilder, {
      ...mocksOpts,
      propsData: {
        ...formBuilderProps,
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
        },
      },
    });

    expect(wrapper.find('[data-test-waiver-builder]').text()).toBe(
      'Waiver Builder'
    );
    expect(wrapper.find('[data-test-custom-question-header]').text()).toBe(
      'Custom Questions'
    );
    expect(wrapper.find('[data-test-liability-waiver]').text()).toBe(
      'Liability Waiver'
    );
    expect(wrapper.find('[data-test-sync]').exists()).toBe(false);
  });
  it('Renders properly with user input, creating child component field', async () => {
    const newProps = Object.assign({}, formBuilderProps);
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

    const wrapper = mount(WaiverBuilder, {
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
    expect(wrapper.find('[data-test-address-label]').exists()).toBe(true);
    const cancelCustomDropdownwrapper = wrapper.find(
      '[data-test-cancel-button]'
    );
    await cancelCustomDropdownwrapper.trigger('click');

    expect(wrapper.find('[data-test-add-custom-question-option-header]'));
  });

  it('renders VendorField and not StandardField for address fields when requiredFieldsInWaivers feature flag is true', () => {
    mocksOpts.mocks.$store.state.user.current_account.active_vendors = [
      'marianatek',
    ];
    mocksOpts.mocks.$store.getters.currentUserActiveVendor = 'marianatek';
    mocksOpts.mocks.$store.getters.featureFlags.requiredFieldsInWaivers = true;

    const wrapper = renderWaiverBuilder({
      ...formBuilderProps,
      form: {
        settings: {
          sync: {
            active: false,
            fields: [],
            vendor: 'marianatek',
          },
          template: {
            btn_color: '',
            btn_text: 'Submit',
          },
        },
        fields: [
          {
            order: 5,
            id: 'address_1',
            label: 'Address Line 1',
            include: true,
            type: 'text',
            required: false,
            index: 5,
          },
          {
            order: 6,
            id: 'city',
            label: 'City',
            include: true,
            type: 'text',
            required: false,
            index: 6,
          },
        ],
      },
    });

    const vendorFields = wrapper.findAllComponents(VendorField);
    const standardFields = wrapper.findAllComponents(StandardField);

    expect(vendorFields.length).toBeGreaterThan(0);
    const addressVendorField = vendorFields.filter(
      (w) => w.props('fieldName') === 'address_1'
    );
    expect(addressVendorField.length).toBe(1);

    const addressStandardField = standardFields.filter(
      (w) => w.props('fieldName') === 'address_1'
    );
    expect(addressStandardField.length).toBe(0);
  });

  it('renders StandardField and not VendorField for address fields when requiredFieldsInWaivers feature flag is false', () => {
    mocksOpts.mocks.$store.state.user.current_account.active_vendors = [
      'marianatek',
    ];
    mocksOpts.mocks.$store.getters.currentUserActiveVendor = 'marianatek';
    mocksOpts.mocks.$store.getters.featureFlags.requiredFieldsInWaivers = false;

    const wrapper = renderWaiverBuilder({
      ...formBuilderProps,
      form: {
        settings: {
          sync: {
            active: false,
            fields: [],
            vendor: 'marianatek',
          },
          template: {
            btn_color: '',
            btn_text: 'Submit',
          },
        },
        fields: [
          {
            order: 5,
            id: 'address_1',
            label: 'Address Line 1',
            include: true,
            type: 'text',
            required: false,
            index: 5,
          },
          {
            order: 6,
            id: 'city',
            label: 'City',
            include: true,
            type: 'text',
            required: false,
            index: 6,
          },
        ],
      },
    });

    const vendorFields = wrapper.findAllComponents(VendorField);
    const standardFields = wrapper.findAllComponents(StandardField);

    const addressStandardField = standardFields.filter(
      (w) => w.props('fieldName') === 'address_1'
    );
    expect(addressStandardField.length).toBe(1);
    const addressVendorField = vendorFields.filter(
      (w) => w.props('fieldName') === 'address_1'
    );
    expect(addressVendorField.length).toBe(0);
  });
});
