import { mount, shallowMount } from '@vue/test-utils';
import UiaConditionStepField from '@/components/Contacts/ContactLists/Conditions/UIA/Fields/UiaConditionStepField.vue';
import UiaOptionalStepAccordion from '@/components/Contacts/ContactLists/Conditions/UIA/Fields/UiaOptionalStepAccordion.vue';
import RadioField from '@/components/Contacts/ContactLists/Conditions/UIA/Fields/RadioField.vue';
import TimeFrameField from '@/components/Contacts/ContactLists/Conditions/UIA/Fields/TimeFrameField.vue';
import CountField from '@/components/Contacts/ContactLists/Conditions/UIA/Fields/CountField.vue';
import MultiSelectField from '@/components/Contacts/ContactLists/Conditions/UIA/Fields/MultiSelectField.vue';
import ExistenceField from '@/components/Contacts/ContactLists/Conditions/UIA/Fields/ExistenceField.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('UiaConditionStepField.vue', () => {
  const baseGlobal = createDefaultMocks().global;

  const fieldStubs = {
    ApolloChoicelist: true,
    BBForm: true,
    BBFormItem: true,
    ApolloNumberInput: true,
    ApolloDatePicker: true,
    ApolloSelect: true,
    LoadingBox: true,
    transition: false,
    ApolloAccordion: true,
  };

  const accordionPassthroughStub = {
    template:
      '<div class="optional-accordion-stub" :data-included="included"><slot v-if="included" /></div>',
    props: ['stepName', 'displayStepNumber', 'included'],
  };

  const mountStep = (fieldProp, displayStepNumber = 1) =>
    mount(UiaConditionStepField, {
      props: { fieldProp, displayStepNumber, templateUuid: 'tpl-uuid' },
      global: {
        ...baseGlobal,
        stubs: {
          ...baseGlobal.stubs,
          ...fieldStubs,
          UiaOptionalStepAccordion: accordionPassthroughStub,
          RadioField: false,
          TimeFrameField: false,
          CountField: false,
          MultiSelectField: false,
          ExistenceField: false,
        },
      },
    });

  const radioFieldProp = {
    type: 'radio',
    name: 'Which Visits?',
    options: [{ option_id: 'all', display_name: 'All visits' }],
    default: { option_id: 'all' },
    isValid: true,
  };

  describe('optional steps from API', () => {
    it('wraps an optional radio step and hides field until included', () => {
      const wrapper = mountStep({
        ...radioFieldProp,
        optional: true,
        included: false,
      });

      const accordion = wrapper.findComponent(UiaOptionalStepAccordion);
      expect(accordion.exists()).toBe(true);
      expect(accordion.props('included')).toBe(false);
      expect(wrapper.findComponent(RadioField).exists()).toBe(false);
    });

    it('shows optional radio field with embedInAccordion when included', () => {
      const wrapper = mountStep({
        ...radioFieldProp,
        optional: true,
        included: true,
      });

      expect(
        wrapper.find('.optional-accordion-stub').attributes('data-included')
      ).toBe('true');
      const field = wrapper.findComponent(RadioField);
      expect(field.props('embedInAccordion')).toBe(true);
      expect(field.props('displayStepNumber')).toBeFalsy();
    });

    it('emits update:included when accordion inclusion checkbox is toggled', async () => {
      const fieldProp = { ...radioFieldProp, optional: true, included: false };
      const wrapper = shallowMount(UiaConditionStepField, {
        props: { fieldProp, displayStepNumber: 1 },
        global: {
          ...baseGlobal,
          stubs: {
            ...baseGlobal.stubs,
            UiaOptionalStepAccordion: false,
            RadioField: true,
          },
        },
      });

      wrapper
        .findComponent(UiaOptionalStepAccordion)
        .vm.$emit('update:included', true);
      expect(wrapper.emitted('update:included')).toEqual([[true]]);
      expect(wrapper.emitted('didValidate')).toBeTruthy();
    });

    it('marks excluded optional steps valid so save is not blocked', async () => {
      const fieldProp = {
        ...radioFieldProp,
        optional: true,
        included: true,
        isValid: false,
      };
      const wrapper = shallowMount(UiaConditionStepField, {
        props: { fieldProp, displayStepNumber: 1 },
        global: {
          ...baseGlobal,
          stubs: {
            ...baseGlobal.stubs,
            UiaOptionalStepAccordion: false,
            RadioField: true,
          },
        },
      });

      wrapper
        .findComponent(UiaOptionalStepAccordion)
        .vm.$emit('update:included', false);
      expect(fieldProp.included).toBe(false);
      expect(fieldProp.isValid).toBe(true);
    });

    it.each([
      [
        'timeframe',
        TimeFrameField,
        {
          type: 'timeframe',
          optional: true,
          included: true,
          name: 'When',
          show: ['within_the_last'],
          default: { option: 'within_the_last', value: [1] },
          isValid: true,
        },
      ],
      [
        'count',
        CountField,
        {
          type: 'count',
          optional: true,
          included: true,
          name: 'Visits',
          show: ['exactly'],
          default: { option: 'exactly', value: [1] },
          isValid: true,
        },
      ],
      [
        'multiselect',
        MultiSelectField,
        {
          type: 'multiselect',
          optional: true,
          included: true,
          name: 'Locations',
          default: { option: 'any', value: [] },
          isValid: true,
        },
      ],
      [
        'include_exclude_multiselect',
        MultiSelectField,
        {
          type: 'include_exclude_multiselect',
          optional: true,
          included: true,
          name: 'Products',
          default: { option: 'any', value: [] },
          isValid: true,
        },
      ],
      [
        'existence',
        ExistenceField,
        {
          type: 'existence',
          optional: true,
          included: true,
          name: 'Has email',
          show: ['is_null', 'is_not_null'],
          default: { option: 'is_null' },
          isValid: true,
        },
      ],
    ])(
      'wraps optional %s step in accordion with embedInAccordion when included',
      (_label, FieldComponent, fieldProp) => {
        const wrapper = mountStep(fieldProp, 3);
        expect(wrapper.find('.optional-accordion-stub').exists()).toBe(true);

        const field = wrapper.findComponent(FieldComponent);
        expect(field.exists()).toBe(true);
        expect(field.props('embedInAccordion')).toBe(true);
      }
    );

    it('emits didValidate from nested field', () => {
      const wrapper = shallowMount(UiaConditionStepField, {
        props: {
          fieldProp: { ...radioFieldProp, optional: true },
          displayStepNumber: 1,
        },
        global: {
          ...baseGlobal,
          stubs: {
            ...baseGlobal.stubs,
            UiaOptionalStepAccordion: {
              template: '<div><slot /></div>',
            },
            RadioField: {
              name: 'RadioField',
              template: '<div />',
              props: ['embedInAccordion', 'fieldProp'],
            },
          },
        },
      });

      wrapper.findComponent({ name: 'RadioField' }).vm.$emit('didValidate');
      expect(wrapper.emitted('didValidate')).toHaveLength(1);
    });
  });

  describe('required steps (optional: false)', () => {
    it('renders radio without accordion when optional is false', () => {
      const wrapper = mountStep({ ...radioFieldProp, optional: false });

      expect(wrapper.findComponent(UiaOptionalStepAccordion).exists()).toBe(
        false
      );

      const field = wrapper.findComponent(RadioField);
      expect(field.props('embedInAccordion')).toBe(false);
      expect(field.props('displayStepNumber')).toBe(1);
    });

    it('renders without accordion when optional is omitted', () => {
      const wrapper = mountStep(radioFieldProp);

      expect(wrapper.findComponent(UiaOptionalStepAccordion).exists()).toBe(
        false
      );
      expect(wrapper.findComponent(RadioField).props('embedInAccordion')).toBe(
        false
      );
    });

    it('renders existence step without accordion when optional is false', () => {
      const wrapper = mountStep({
        type: 'existence',
        optional: false,
        name: 'Has email',
        show: ['is_null', 'is_not_null'],
        default: { option: 'is_null' },
        isValid: true,
      });

      expect(wrapper.find('.optional-accordion-stub').exists()).toBe(false);
      const field = wrapper.findComponent(ExistenceField);
      expect(field.props('embedInAccordion')).toBe(false);
      expect(field.props('displayStepNumber')).toBe(1);
    });
  });
});
