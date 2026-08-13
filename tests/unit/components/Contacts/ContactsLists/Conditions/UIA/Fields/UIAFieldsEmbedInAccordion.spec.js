import { shallowMount } from '@vue/test-utils';
import RadioField from '@/components/Contacts/ContactLists/Conditions/UIA/Fields/RadioField.vue';
import CountField from '@/components/Contacts/ContactLists/Conditions/UIA/Fields/CountField.vue';
import TimeFrameField from '@/components/Contacts/ContactLists/Conditions/UIA/Fields/TimeFrameField.vue';
import MultiSelectField from '@/components/Contacts/ContactLists/Conditions/UIA/Fields/MultiSelectField.vue';
import ExistenceField from '@/components/Contacts/ContactLists/Conditions/UIA/Fields/ExistenceField.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';

describe('UIA field embedInAccordion layout', () => {
  const baseGlobal = createDefaultMocks().global;

  const timeFrameStubs = {
    ...baseGlobal.stubs,
    ApolloChoicelist: true,
    BBForm: true,
    BBFormItem: true,
    ApolloNumberInput: true,
    ApolloDatePicker: true,
    transition: false,
  };

  describe.each([
    [
      'RadioField',
      RadioField,
      {
        fieldProp: {
          step: 2,
          name: 'Which Visits?',
          options: [{ option_id: 'all', display_name: 'All visits' }],
          default: { option_id: 'all' },
          isValid: true,
        },
      },
      baseGlobal,
    ],
    [
      'CountField',
      CountField,
      {
        fieldProp: {
          step: 2,
          name: 'Visit count',
          show: ['exactly'],
          default: { option: 'exactly', value: [1] },
          isValid: true,
        },
      },
      { ...baseGlobal, stubs: { ...baseGlobal.stubs, ApolloChoicelist: true } },
    ],
    [
      'TimeFrameField',
      TimeFrameField,
      {
        fieldProp: {
          step: 2,
          name: 'When did they visit',
          show: ['within_the_last'],
          default: { option: 'within_the_last', value: [5] },
          isValid: true,
        },
      },
      { ...baseGlobal, stubs: timeFrameStubs },
    ],
    [
      'MultiSelectField',
      MultiSelectField,
      {
        fieldProp: {
          step: 2,
          name: 'Locations',
          default: { option: 'any', value: [] },
          isValid: true,
        },
        templateUuid: 'tpl-1',
      },
      { ...baseGlobal, stubs: { ...baseGlobal.stubs, ApolloChoicelist: true } },
    ],
    [
      'ExistenceField',
      ExistenceField,
      {
        fieldProp: {
          step: 2,
          name: 'Has email',
          show: ['is_null', 'is_not_null'],
          default: { option: 'is_null' },
          isValid: true,
        },
      },
      { ...baseGlobal, stubs: { ...baseGlobal.stubs, ApolloChoicelist: true } },
    ],
  ])('%s', (name, Component, extraProps, global) => {
    const mountField = (embedInAccordion) =>
      shallowMount(Component, {
        props: { ...extraProps, embedInAccordion },
        global,
      });

    it('uses optional-step-field-body and hides step chrome when embedded', async () => {
      const wrapper = mountField(true);
      await nextTick();

      expect(wrapper.classes()).toContain('optional-step-field-body');
      expect(wrapper.classes()).not.toContain('field-container');
      expect(wrapper.find('.card-condition').exists()).toBe(false);
      expect(wrapper.find('.field-step').exists()).toBe(false);
      expect(wrapper.find('.field-title').exists()).toBe(false);
    });

    it('uses field-container with step badge and title when not embedded', async () => {
      const wrapper = mountField(false);
      await nextTick();

      expect(wrapper.classes()).toContain('field-container');
      expect(wrapper.find('.card-condition').exists()).toBe(true);
      expect(wrapper.find('.field-step').exists()).toBe(true);
      expect(wrapper.find('.field-title').text()).toBe(
        extraProps.fieldProp.name
      );
    });
  });
});
