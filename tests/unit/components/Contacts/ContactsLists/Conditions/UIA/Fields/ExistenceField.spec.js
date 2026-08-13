import { shallowMount } from '@vue/test-utils';
import ExistenceField from '@/components/Contacts/ContactLists/Conditions/UIA/Fields/ExistenceField.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('ExistenceField.vue', () => {
  const baseGlobal = createDefaultMocks().global;

  const createFieldProp = (overrides = {}) => ({
    step: 1,
    name: 'Has email',
    type: 'existence',
    show: ['is_null', 'is_not_null'],
    default: { option: 'is_null' },
    isValid: false,
    ...overrides,
  });

  it('renders choices filtered by schema.show', () => {
    const wrapper = shallowMount(ExistenceField, {
      props: {
        fieldProp: createFieldProp({ show: ['is_not_null'] }),
      },
      global: baseGlobal,
    });

    expect(wrapper.vm.choices).toEqual([
      { label: 'Has', value: 'is_not_null' },
    ]);
  });

  it('writes default.option and validates on change', async () => {
    const fieldProp = createFieldProp();
    const wrapper = shallowMount(ExistenceField, {
      props: { fieldProp },
      global: baseGlobal,
    });

    expect(fieldProp.default).toEqual({ option: 'is_null' });
    expect(fieldProp.isValid).toBe(true);

    wrapper.vm.form.selectedOption = 'is_not_null';
    wrapper.vm.didChange();
    await wrapper.vm.$nextTick();

    expect(fieldProp.default).toEqual({ option: 'is_not_null' });
    expect(fieldProp.isValid).toBe(true);
  });

  it('emits didValidate', async () => {
    const wrapper = shallowMount(ExistenceField, {
      props: { fieldProp: createFieldProp() },
      global: baseGlobal,
    });

    expect(wrapper.emitted('didValidate')).toBeTruthy();
  });
  it('uses optional-step-field-body when embedInAccordion is true', () => {
    const wrapper = shallowMount(ExistenceField, {
      props: {
        fieldProp: createFieldProp(),
        embedInAccordion: true,
      },
      global: baseGlobal,
    });

    expect(wrapper.classes()).toContain('optional-step-field-body');
    expect(wrapper.find('.field-step').exists()).toBe(false);
    expect(wrapper.find('.field-title').exists()).toBe(false);
  });
});
