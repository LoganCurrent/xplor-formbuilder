import { mount } from '@vue/test-utils';
import StandardField from '@/components/Forms/Form/Fields/StandardField.vue';
import { createDefaultMocks } from 'tests/test-helpers';

jest.mock('@/event-bus');

describe('StandardField.vue', () => {
  const standardFieldProps = {
    fieldIndex: 0,
    fieldName: '',
    placeholder: '',
    include: false,
    disabled: null,
    shadow: null,
    field: null,
    countries: [
      {
        label: 'United States',
        value: 'US',
      },
    ],
    model: false,
    vendorSyncSettings: {
      active: true,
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
  };

  const renderStandardField = (
    propsData,
    currentUserActiveVendor = 'marianatek'
  ) => {
    const mocksOpts = createDefaultMocks();

    mocksOpts.mocks.$store.state.user.current_account.active_vendors = [
      'mindbody',
      'marianatek',
    ];
    mocksOpts.mocks.$store.getters.currentUserActiveVendor =
      currentUserActiveVendor;

    return mount(StandardField, {
      ...mocksOpts,
      propsData,
    });
  };
  it('Renders properly from first name type default state', async () => {
    const newProps = Object.assign({}, standardFieldProps);
    newProps.fieldName = 'first_name';
    newProps.placeholder = 'First Name';
    const wrapper = renderStandardField(newProps, 'mindbody');
    expect(wrapper.find('[data-test-placeholder]').exists()).toBe(true);
    expect(wrapper.find('[data-test-include-switch]').exists()).toBe(true);
    expect(wrapper.find('[data-test-placeholder]').text()).toBe('First Name');
  });
  it('Renders properly from country type default state', async () => {
    const newProps = Object.assign({}, standardFieldProps);
    newProps.fieldName = 'country';
    newProps.placeholder = 'Country';
    const wrapper = renderStandardField(newProps, 'mindbody');
    expect(wrapper.find('[data-test-field-placeholder-country]').exists()).toBe(
      true
    );
    expect(wrapper.find('[data-test-field-placeholder-country]').exists()).toBe(
      true
    );

    expect(wrapper.find('[data-test-country-dropdown]').exists()).toBe(true);
    expect(wrapper.find('[data-test-include-switch]').exists()).toBe(true);
    expect(wrapper.find('[data-test-field-placeholder-country]').text()).toBe(
      'Country'
    );
  });
});
