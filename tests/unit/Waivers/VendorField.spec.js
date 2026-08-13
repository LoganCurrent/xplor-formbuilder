import VendorField from '@/components/Waivers/Waiver/Fields/VendorField.vue';
import { mount } from '@vue/test-utils';
import { getWrapperProps } from 'tests/test-helpers';

const vendorFieldProps = {
  placeholder: 'Day',
  disabled: true,
  include: true,
  fieldName: 'birthday_day',
  shadow: true,
  fieldIndex: true,
  required: true,
};

describe('VendorField.vue', () => {
  it('disables the include switch when field is disabled', () => {
    const props = {
      ...vendorFieldProps,
      fieldName: 'birthday_day',
      include: true,
      disabled: true,
    };
    const wrapper = mount(VendorField, {
      propsData: props,
    });
    const includeSwitch = wrapper.find('[data-test-include-switch]');
    // the include switch should exist
    expect(includeSwitch.exists()).toBe(true);
    // the include switch should be disabled
    expect(getWrapperProps(includeSwitch).disabled).toBe(true);

    const requiredCheckbox = wrapper.find('[data-test-required-checkbox]');
    expect(getWrapperProps(requiredCheckbox).disabled).toBe(true);
  });
});
