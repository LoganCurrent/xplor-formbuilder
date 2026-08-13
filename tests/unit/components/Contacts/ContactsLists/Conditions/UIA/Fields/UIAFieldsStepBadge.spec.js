import { shallowMount } from '@vue/test-utils';
import { nextTick } from 'vue';
import RadioField from '@/components/Contacts/ContactLists/Conditions/UIA/Fields/RadioField.vue';
import CountField from '@/components/Contacts/ContactLists/Conditions/UIA/Fields/CountField.vue';
import ExistenceField from '@/components/Contacts/ContactLists/Conditions/UIA/Fields/ExistenceField.vue';
import TimeFrameField from '@/components/Contacts/ContactLists/Conditions/UIA/Fields/TimeFrameField.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('UIA field step badge (displayStepNumber)', () => {
  const baseGlobal = createDefaultMocks().global;

  it('RadioField shows displayStepNumber when provided', () => {
    const wrapper = shallowMount(RadioField, {
      props: {
        fieldProp: {
          step: 4,
          name: 'Test',
          options: [{ option_id: 1, display_name: 'Is' }],
          default: { option_id: 1 },
          isValid: true,
        },
        displayStepNumber: 1,
      },
      global: baseGlobal,
    });
    expect(wrapper.find('.field-step').text()).toBe('1');
  });

  it('RadioField falls back to field.step when displayStepNumber is unset', () => {
    const wrapper = shallowMount(RadioField, {
      props: {
        fieldProp: {
          step: 4,
          name: 'Test',
          options: [{ option_id: 1, display_name: 'Is' }],
          default: { option_id: 1 },
          isValid: true,
        },
      },
      global: baseGlobal,
    });
    expect(wrapper.find('.field-step').text()).toBe('4');
  });

  it('CountField shows displayStepNumber when provided', () => {
    const wrapper = shallowMount(CountField, {
      props: {
        fieldProp: {
          step: 3,
          name: 'Visits',
          show: ['exactly'],
          default: { option: 'exactly', value: [1] },
          isValid: true,
        },
        displayStepNumber: 2,
      },
      global: baseGlobal,
    });
    expect(wrapper.find('.field-step').text()).toBe('2');
  });

  it('ExistenceField shows displayStepNumber when provided', () => {
    const wrapper = shallowMount(ExistenceField, {
      props: {
        fieldProp: {
          step: 4,
          name: 'Has email',
          show: ['is_null', 'is_not_null'],
          default: { option: 'is_null' },
          isValid: true,
        },
        displayStepNumber: 1,
      },
      global: baseGlobal,
    });
    expect(wrapper.find('.field-step').text()).toBe('1');
  });

  it('TimeFrameField shows displayStepNumber when provided', async () => {
    const wrapper = shallowMount(TimeFrameField, {
      props: {
        fieldProp: {
          step: 4,
          name: 'When',
          show: ['within_the_last'],
          default: { option: 'within_the_last', value: [5] },
          isValid: true,
        },
        displayStepNumber: 1,
      },
      global: {
        ...baseGlobal,
        stubs: {
          ...baseGlobal.stubs,
          ApolloChoicelist: true,
          BBForm: true,
          BBFormItem: true,
          ApolloNumberInput: true,
          ApolloDatePicker: true,
          transition: false,
        },
      },
    });
    await nextTick();
    expect(wrapper.find('.field-step').text()).toBe('1');
  });
});
