import { mount, shallowMount } from '@vue/test-utils';
import { nextTick } from 'vue';
import TimeFrameField from '@/components/Contacts/ContactLists/Conditions/UIA/Fields/TimeFrameField.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('UIA TimeFrameField.vue', () => {
  const baseGlobal = createDefaultMocks().global;

  const passthroughStub = { template: '<div><slot /></div>' };

  const ApolloChoicelistStub = {
    name: 'ApolloChoicelist',
    props: ['modelValue', 'choices', 'name'],
    emits: ['update:modelValue', 'change'],
    template:
      '<div :data-choicelist="name" @click="$emit(\'change\', choices && choices[0] && choices[0].value)" />',
  };

  const ApolloNumberInputStub = {
    name: 'ApolloNumberInput',
    props: ['modelValue', 'min', 'max'],
    emits: ['update:modelValue', 'change'],
    template:
      '<input class="apollo-number-input" :value="modelValue" @input="$emit(\'change\')" @change="$emit(\'change\')" />',
  };

  const ApolloInputDateStub = {
    name: 'ApolloInputDate',
    props: ['modelValue', 'mode', 'format', 'placeholder', 'required'],
    emits: ['update:modelValue', 'change'],
    template:
      '<input class="apollo-input-date" :data-mode="mode || \'single\'" :value="modelValue" @input="$emit(\'change\')" @change="$emit(\'change\')" />',
  };

  const timeFrameStubs = {
    ...baseGlobal.stubs,
    ApolloChoicelist: ApolloChoicelistStub,
    BBForm: passthroughStub,
    BBFormItem: passthroughStub,
    ApolloNumberInput: ApolloNumberInputStub,
    ApolloInputDate: ApolloInputDateStub,
    transition: passthroughStub,
  };

  const mountField = (fieldProp, extraProps = {}, { deep = true } = {}) => {
    const mountFn = deep ? mount : shallowMount;
    return mountFn(TimeFrameField, {
      props: { fieldProp, ...extraProps },
      global: { ...baseGlobal, stubs: timeFrameStubs },
    });
  };

  const findChoicelist = (wrapper, name) =>
    wrapper
      .findAllComponents({ name: 'ApolloChoicelist' })
      .find((w) => w.props('name') === name);

  const baseField = (overrides = {}) => ({
    step: 2,
    name: 'Time Frame',
    show: ['within_the_last'],
    isValid: false,
    ...overrides,
  });

  it('mounts without error when show includes newer timeframe operators', async () => {
    const fieldProp = {
      step: 2,
      name: 'Time Frame',
      optional: true,
      included: true,
      show: [
        'less_than_in_past',
        'less_than_in_future',
        'greater_than_in_past',
        'greater_than_in_future',
        'within_the_last',
        'all_time',
      ],
      isValid: false,
    };

    expect(() => mountField(fieldProp)).not.toThrow();

    const wrapper = mountField(fieldProp);
    await nextTick();

    expect(wrapper.vm.form.selectedOption).toBe('less_than_in_future');
    expect(fieldProp.default).toEqual({
      option: 'less_than_in_future',
      value: [1],
    });
    expect(fieldProp.isValid).toBe(true);
  });

  it('initializes default when optional step has no saved default', async () => {
    const fieldProp = {
      step: 2,
      name: 'Time Frame',
      show: ['within_the_last'],
      isValid: false,
    };

    const wrapper = mountField(fieldProp, { embedInAccordion: true });
    await nextTick();

    expect(fieldProp.default).toEqual({
      option: 'within_the_last',
      value: [1],
    });
    expect(wrapper.vm.form.selectedOption).toBe('within_the_last');
    expect(fieldProp.isValid).toBe(true);
  });

  it('skips unknown operators in show without crashing', async () => {
    const fieldProp = {
      step: 2,
      name: 'Time Frame',
      show: ['unknown_operator', 'within_the_last'],
      isValid: false,
    };

    expect(() => mountField(fieldProp)).not.toThrow();

    const wrapper = mountField(fieldProp);
    await nextTick();

    expect(wrapper.vm.relativePastOptions).toHaveLength(1);
    expect(wrapper.vm.form.selectedOption).toBe('within_the_last');
  });

  it('restores saved less_than_in_past values when editing', async () => {
    const fieldProp = {
      step: 2,
      name: 'Time Frame',
      show: ['less_than_in_past', 'within_the_last'],
      default: { option: 'less_than_in_past', value: [30] },
      isValid: true,
    };

    const wrapper = mountField(fieldProp);
    await nextTick();

    expect(wrapper.vm.form.selectedOption).toBe('less_than_in_past');
    expect(wrapper.vm.form.valueOne).toBe(30);
    expect(fieldProp.default).toEqual({
      option: 'less_than_in_past',
      value: [30],
    });
  });

  it('labels less than and greater than operators in the options map', async () => {
    const fieldProp = {
      step: 2,
      name: 'Time Frame',
      show: ['less_than_in_past', 'greater_than_in_future'],
      isValid: false,
    };

    const wrapper = mountField(fieldProp);
    await nextTick();

    expect(wrapper.vm.relativePastOptions[0].label).toBe('Less than');
    expect(wrapper.vm.relativeTodayOptions[0].label).toBe('Greater than');
  });

  it('restores string-shaped default values when editing', async () => {
    const fieldProp = {
      step: 2,
      name: 'Time Frame',
      show: ['less_than_in_future', 'all_time'],
      default: 'all_time',
      isValid: true,
    };

    const wrapper = mountField(fieldProp);
    await nextTick();

    expect(wrapper.vm.form.selectedOption).toBe('all_time');
    expect(wrapper.vm.showTimeType).toBe('static');
    expect(fieldProp.default.option).toBe('all_time');
  });

  it('sets showTimeType when auto-selecting first operator in mixed mode', async () => {
    const fieldProp = {
      step: 2,
      name: 'Time Frame',
      show: ['within_the_last', 'all_time'],
      isValid: false,
    };

    const wrapper = mountField(fieldProp);
    await nextTick();

    expect(wrapper.vm.showTimeType).toBe('relative');
    expect(wrapper.vm.showTimeTypeChecker).toBe('relative');
    expect(wrapper.vm.form.selectedOption).toBe('within_the_last');
    expect(fieldProp.isValid).toBe(true);
  });

  it('does not mark step valid when relative/static mode is unset', async () => {
    const fieldProp = {
      step: 2,
      name: 'Time Frame',
      show: ['within_the_last', 'all_time'],
      isValid: false,
    };

    const wrapper = mountField(fieldProp);
    await nextTick();

    wrapper.vm.showTimeType = null;
    wrapper.vm.validate();

    expect(fieldProp.isValid).toBe(false);
  });

  it('persists all_time with empty selected_value payload shape', async () => {
    const fieldProp = {
      step: 2,
      name: 'Time Frame',
      show: ['all_time'],
      isValid: false,
    };

    mountField(fieldProp);
    await nextTick();

    expect(fieldProp.default).toEqual({
      option: 'all_time',
      value: [],
    });
  });

  it('uses displayStepNumber for the step badge when provided', async () => {
    const fieldProp = {
      step: 2,
      name: 'Time Frame',
      show: ['within_the_last'],
      isValid: false,
    };

    const wrapper = mountField(fieldProp, { displayStepNumber: 5 });
    await nextTick();

    expect(wrapper.vm.stepBadge).toBe(5);
  });

  it('auto-selects the only static option in static-only mode', async () => {
    const fieldProp = {
      step: 2,
      name: 'Time Frame',
      show: ['before'],
      isValid: false,
    };

    const wrapper = mountField(fieldProp);
    await nextTick();

    expect(wrapper.vm.showTimeType).toBe('static');
    expect(wrapper.vm.form.selectedOption).toBe('before');
  });

  it('restores saved between range values when editing', async () => {
    const fieldProp = {
      step: 2,
      name: 'Time Frame',
      show: ['between'],
      default: {
        option: 'between',
        value: ['2024-01-01', '2024-01-31'],
      },
      isValid: true,
    };

    const wrapper = mountField(fieldProp);
    await nextTick();

    expect(wrapper.vm.form.selectedOption).toBe('between');
    expect(wrapper.vm.form.valueRange).toEqual(['2024-01-01', '2024-01-31']);
  });

  it('restores scalar default values as a single-element array', async () => {
    const fieldProp = {
      step: 2,
      name: 'Time Frame',
      show: ['before'],
      default: { option: 'before', value: '2024-06-01' },
      isValid: true,
    };

    const wrapper = mountField(fieldProp);
    await nextTick();

    expect(wrapper.vm.form.valueDate).toBe('2024-06-01');
    expect(wrapper.vm.form.selectedOption).toBe('before');
  });

  it('didSelect switches back to the last relative option in mixed mode', async () => {
    const fieldProp = {
      step: 2,
      name: 'Time Frame',
      show: ['within_the_last', 'all_time'],
      isValid: false,
    };

    const wrapper = mountField(fieldProp);
    await nextTick();

    wrapper.vm.showTimeType = 'relative';
    wrapper.vm.form.selectedOption = 'all_time';
    wrapper.vm.didSelect();

    expect(wrapper.vm.form.selectedOption).toBe('within_the_last');
    expect(fieldProp.default.option).toBe('within_the_last');
  });

  it('didSelect switches back to the last static option in mixed mode', async () => {
    const fieldProp = {
      step: 2,
      name: 'Time Frame',
      show: ['within_the_last', 'all_time'],
      isValid: false,
    };

    const wrapper = mountField(fieldProp);
    await nextTick();

    wrapper.vm.showTimeType = 'static';
    wrapper.vm.form.selectedOption = 'within_the_last';
    wrapper.vm.didSelect();

    expect(wrapper.vm.form.selectedOption).toBe('all_time');
    expect(fieldProp.default.option).toBe('all_time');
  });

  it('didChange persists between range values and validates', async () => {
    const fieldProp = {
      step: 2,
      name: 'Time Frame',
      show: ['between'],
      isValid: false,
    };

    const wrapper = mountField(fieldProp);
    await nextTick();

    wrapper.vm.form.valueRange = ['2024-01-01', '2024-01-31'];
    wrapper.vm.didChange('between');

    expect(fieldProp.default).toEqual({
      option: 'between',
      value: ['2024-01-01', '2024-01-31'],
    });
    expect(fieldProp.isValid).toBe(true);
  });

  it('didChange persists static date values', async () => {
    const fieldProp = {
      step: 2,
      name: 'Time Frame',
      show: ['before'],
      isValid: false,
    };

    const wrapper = mountField(fieldProp);
    await nextTick();

    wrapper.vm.form.valueDate = '2024-06-15';
    wrapper.vm.didChange('before');

    expect(fieldProp.default).toEqual({
      option: 'before',
      value: ['2024-06-15'],
    });
    expect(fieldProp.isValid).toBe(true);
  });

  it('marks relative steps invalid when days are negative', async () => {
    const fieldProp = {
      step: 2,
      name: 'Time Frame',
      show: ['within_the_last'],
      isValid: true,
    };

    const wrapper = mountField(fieldProp);
    await nextTick();

    wrapper.vm.form.valueOne = -1;
    wrapper.vm.validate();

    expect(fieldProp.isValid).toBe(false);
  });

  it('marks between steps invalid when the range is incomplete', async () => {
    const fieldProp = {
      step: 2,
      name: 'Time Frame',
      show: ['between'],
      isValid: true,
    };

    const wrapper = mountField(fieldProp);
    await nextTick();

    wrapper.vm.form.valueRange = ['2024-01-01', null];
    wrapper.vm.validate();

    expect(fieldProp.isValid).toBe(false);
  });

  it('marks static date steps invalid when no date is selected', async () => {
    const fieldProp = {
      step: 2,
      name: 'Time Frame',
      show: ['before'],
      isValid: true,
    };

    const wrapper = mountField(fieldProp);
    await nextTick();

    wrapper.vm.form.valueDate = null;
    wrapper.vm.validate();

    expect(fieldProp.isValid).toBe(false);
  });

  it('emits didValidate when validation runs', async () => {
    const fieldProp = {
      step: 2,
      name: 'Time Frame',
      show: ['within_the_last'],
      isValid: false,
    };

    const wrapper = mountField(fieldProp);
    await nextTick();

    wrapper.vm.validate();

    expect(wrapper.emitted('didValidate')).toHaveLength(2);
  });

  it('returns early from didChange when no option is selected', async () => {
    const fieldProp = {
      step: 2,
      name: 'Time Frame',
      show: ['within_the_last'],
      isValid: false,
    };

    const wrapper = mountField(fieldProp);
    await nextTick();

    wrapper.vm.form.selectedOption = 'missing_operator';
    wrapper.vm.didChange();

    expect(fieldProp.default.option).toBe('within_the_last');
  });

  it('returns early from validate when no option is selected', async () => {
    const fieldProp = {
      step: 2,
      name: 'Time Frame',
      show: ['within_the_last'],
      isValid: true,
    };

    const wrapper = mountField(fieldProp);
    await nextTick();

    wrapper.vm.form.selectedOption = 'missing_operator';
    wrapper.vm.validate();

    expect(fieldProp.isValid).toBe(true);
  });

  describe('layout and computed state', () => {
    it('renders step badge and title in the default layout', async () => {
      const fieldProp = baseField({ step: 3, name: 'Visit window' });

      const wrapper = mountField(fieldProp);
      await nextTick();

      expect(wrapper.find('.field-step').text()).toBe('3');
      expect(wrapper.find('.field-title').text()).toBe('Visit window');
      expect(wrapper.classes()).toContain('field-container');
    });

    it('renders accordion layout without step badge or title', async () => {
      const fieldProp = baseField();

      const wrapper = mountField(fieldProp, { embedInAccordion: true });
      await nextTick();

      expect(wrapper.find('.field-step').exists()).toBe(false);
      expect(wrapper.find('.field-title').exists()).toBe(false);
      expect(wrapper.classes()).toContain('optional-step-field-body');
    });

    it('uses field.step for stepBadge when displayStepNumber is not set', async () => {
      const wrapper = mountField(baseField({ step: 7 }));
      await nextTick();

      expect(wrapper.vm.stepBadge).toBe(7);
    });

    it('exposes mixed-mode chooser when relative and static operators are shown', async () => {
      const wrapper = mountField(
        baseField({ show: ['within_the_last', 'all_time'] })
      );
      await nextTick();

      expect(wrapper.vm.showTimeTypeOptions).toBe(true);
      expect(findChoicelist(wrapper, 'relative-options').exists()).toBe(true);
    });

    it('returns null from showTimeTypeChecker when mode is unset', async () => {
      const wrapper = mountField(
        baseField({ show: ['within_the_last', 'all_time'] })
      );
      await nextTick();

      wrapper.vm.showTimeType = null;

      expect(wrapper.vm.showTimeTypeChecker).toBeNull();
    });

    it('returns static from showTimeTypeChecker when static mode is selected', async () => {
      const wrapper = mountField(baseField({ show: ['before'] }));
      await nextTick();

      expect(wrapper.vm.showTimeTypeChecker).toBe('static');
    });
  });

  describe('operator grouping', () => {
    it('groups future operators into relativeTodayOptions', async () => {
      const wrapper = mountField(
        baseField({ show: ['within_the_next', 'less_than_in_future'] })
      );
      await nextTick();

      expect(wrapper.vm.showRelativeToday).toBe(true);
      expect(wrapper.vm.relativeTodayOptions.map((o) => o.field)).toEqual([
        'within_the_next',
        'less_than_in_future',
      ]);
    });

    it('groups past operators into relativePastOptions', async () => {
      const wrapper = mountField(
        baseField({
          show: ['greater_than_in_past', 'at_least_in_past', 'exactly_in_past'],
        })
      );
      await nextTick();

      expect(wrapper.vm.showRelativePast).toBe(true);
      expect(wrapper.vm.relativePastOptions.map((o) => o.field)).toEqual([
        'greater_than_in_past',
        'at_least_in_past',
        'exactly_in_past',
      ]);
    });

    it('handles an empty show list without crashing', async () => {
      const fieldProp = baseField({ show: [] });

      expect(() => mountField(fieldProp)).not.toThrow();

      const wrapper = mountField(fieldProp);
      await nextTick();

      expect(wrapper.vm.relativeTodayOptions).toHaveLength(0);
      expect(wrapper.vm.relativePastOptions).toHaveLength(0);
      expect(wrapper.vm.staticOptions).toHaveLength(0);
    });

    it('does not restore values when saved default option is unknown', async () => {
      const fieldProp = baseField({
        show: ['within_the_last'],
        default: { option: 'unknown_operator', value: [5] },
      });

      const wrapper = mountField(fieldProp);
      await nextTick();

      expect(wrapper.vm.form.selectedOption).toBe('within_the_last');
      expect(wrapper.vm.form.valueOne).toBe(1);
    });
  });

  describe('persistence and validation', () => {
    it('persists none with an empty value array', async () => {
      const fieldProp = baseField({ show: ['none'] });

      mountField(fieldProp);
      await nextTick();

      expect(fieldProp.default).toEqual({
        option: 'none',
        value: [],
      });
      expect(fieldProp.isValid).toBe(true);
    });

    it('restores relative valueTwo from saved defaults', async () => {
      const fieldProp = baseField({
        show: ['within_the_last'],
        default: { option: 'within_the_last', value: [14, 7] },
        isValid: true,
      });

      const wrapper = mountField(fieldProp);
      await nextTick();

      expect(wrapper.vm.form.valueOne).toBe(14);
      expect(wrapper.vm.form.valueTwo).toBe(7);
    });

    it('sets default.option from selectedOption when option was unset', async () => {
      const fieldProp = baseField({ show: ['within_the_last'] });
      fieldProp.default = { option: null, value: [] };

      const wrapper = mountField(fieldProp);
      await nextTick();

      wrapper.vm.field.default.option = null;
      wrapper.vm.didChange();

      expect(fieldProp.default.option).toBe('within_the_last');
    });

    it('marks isPristine false after didChange runs', async () => {
      const wrapper = mountField(baseField());
      await nextTick();

      expect(wrapper.vm.isPristine).toBe(false);
    });

    it('validates after and specific static operators when a date is set', async () => {
      const afterField = baseField({ show: ['after'] });
      const afterWrapper = mountField(afterField);
      await nextTick();
      afterWrapper.vm.form.valueDate = '2024-07-01';
      afterWrapper.vm.didChange('after');
      expect(afterField.isValid).toBe(true);

      const specificField = baseField({ show: ['specific'] });
      const specificWrapper = mountField(specificField);
      await nextTick();
      specificWrapper.vm.form.valueDate = '2024-08-01';
      specificWrapper.vm.didChange('specific');
      expect(specificField.isValid).toBe(true);
    });

    it('does not auto-select when multiple static options are available', async () => {
      const fieldProp = baseField({ show: ['before', 'all_time'] });
      const wrapper = mountField(fieldProp);
      await nextTick();

      expect(wrapper.vm.showTimeType).toBe('static');
      expect(wrapper.vm.form.selectedOption).toBeNull();
      expect(fieldProp.default).toEqual({ option: null, value: [] });
    });

    it('lastOption ignores unknown fields', async () => {
      const wrapper = mountField(baseField());
      await nextTick();

      wrapper.vm.lastRelativeOption = 'within_the_last';
      wrapper.vm.lastStaticOption = 'all_time';
      wrapper.vm.lastOption('missing_operator');

      expect(wrapper.vm.lastRelativeOption).toBe('within_the_last');
      expect(wrapper.vm.lastStaticOption).toBe('all_time');
    });

    it('lastOption tracks the last static selection', async () => {
      const wrapper = mountField(baseField({ show: ['before', 'all_time'] }));
      await nextTick();

      wrapper.vm.form.selectedOption = 'all_time';
      wrapper.vm.lastOption('all_time');

      expect(wrapper.vm.lastStaticOption).toBe('all_time');
    });
  });

  describe('event-driven interactions', () => {
    it('didSelect via choicelist switches back to the last relative option', async () => {
      const fieldProp = baseField({ show: ['within_the_last', 'all_time'] });
      const wrapper = mountField(fieldProp);
      await nextTick();

      wrapper.vm.showTimeType = 'relative';
      wrapper.vm.form.selectedOption = 'all_time';

      await findChoicelist(wrapper, 'relative-options').vm.$emit('change');

      expect(wrapper.vm.form.selectedOption).toBe('within_the_last');
      expect(fieldProp.default.option).toBe('within_the_last');
    });

    it('didChange via static choicelist persists the selected static operator', async () => {
      const fieldProp = baseField({ show: ['before', 'all_time'] });
      const wrapper = mountField(fieldProp, {}, { deep: true });
      await nextTick();

      wrapper.vm.form.selectedOption = 'all_time';
      await findChoicelist(wrapper, 'static-options').vm.$emit(
        'change',
        'all_time'
      );

      expect(fieldProp.default).toEqual({
        option: 'all_time',
        value: [],
      });
      expect(fieldProp.isValid).toBe(true);
    });

    it('didChange via relative choicelist persists relative day counts', async () => {
      const fieldProp = baseField({
        show: ['within_the_last', 'less_than_in_past'],
      });
      const wrapper = mountField(fieldProp, {}, { deep: true });
      await nextTick();

      await findChoicelist(wrapper, 'relative-past-options').vm.$emit(
        'change',
        'less_than_in_past'
      );

      expect(fieldProp.default.option).toBe('less_than_in_past');
      expect(fieldProp.default.value).toEqual([1]);
    });

    it('didSelect switches to lastRelativeOption when current selection is invalid', async () => {
      const fieldProp = baseField({ show: ['within_the_last', 'all_time'] });
      const wrapper = mountField(fieldProp);
      await nextTick();

      wrapper.vm.showTimeType = 'relative';
      wrapper.vm.form.selectedOption = 'missing_operator';
      wrapper.vm.didSelect();

      expect(wrapper.vm.form.selectedOption).toBe('within_the_last');
    });

    it('emits didValidate when number input changes in relative mode', async () => {
      const wrapper = mountField(
        baseField({ show: ['less_than_in_past'] }),
        {},
        { deep: true }
      );
      await nextTick();

      const emittedBefore = wrapper.emitted('didValidate')?.length ?? 0;
      await wrapper
        .findComponent({ name: 'ApolloNumberInput' })
        .vm.$emit('change');

      expect(wrapper.emitted('didValidate').length).toBeGreaterThan(
        emittedBefore
      );
    });

    it('renders relative today inputs and helper copy', async () => {
      const wrapper = mountField(
        baseField({ show: ['within_the_next'] }),
        {},
        { deep: true }
      );
      await nextTick();

      expect(wrapper.text()).toContain('RELATIVE TO TODAY');
      expect(wrapper.find('.desc-text').exists()).toBe(true);
      expect(findChoicelist(wrapper, 'relative-today-options').exists()).toBe(
        true
      );
    });

    it('persists between range updates from the date picker', async () => {
      const fieldProp = baseField({ show: ['between'] });
      const wrapper = mountField(fieldProp, {}, { deep: true });
      await nextTick();

      wrapper.vm.form.valueRange = ['2024-02-01', '2024-02-28'];
      await wrapper
        .findComponent({ name: 'ApolloInputDate' })
        .vm.$emit('change');

      expect(fieldProp.default).toEqual({
        option: 'between',
        value: ['2024-02-01', '2024-02-28'],
      });
      expect(fieldProp.isValid).toBe(true);
    });

    it('didChange via relative today choicelist updates the saved operator', async () => {
      const fieldProp = baseField({
        show: ['within_the_next', 'within_the_last'],
      });
      const wrapper = mountField(fieldProp, {}, { deep: true });
      await nextTick();

      wrapper.vm.form.selectedOption = 'within_the_last';
      await findChoicelist(wrapper, 'relative-past-options').vm.$emit(
        'change',
        'within_the_last'
      );

      expect(fieldProp.default.option).toBe('within_the_last');
    });

    it('initializes field.default.option inside didChange when option is unset', async () => {
      const fieldProp = baseField();
      const wrapper = mountField(fieldProp);
      await nextTick();

      fieldProp.default = { option: null, value: [] };
      wrapper.vm.didChange();

      expect(fieldProp.default).toEqual({
        option: 'within_the_last',
        value: [1],
      });
    });

    it('renders static operator helper copy for before and after', async () => {
      const beforeWrapper = mountField(
        baseField({ show: ['before'] }),
        {},
        { deep: true }
      );
      await nextTick();
      expect(beforeWrapper.find('.desc-text').text()).toContain(
        'Before Oct 10th'
      );

      const afterWrapper = mountField(
        baseField({ show: ['after'] }),
        {},
        { deep: true }
      );
      await nextTick();
      expect(afterWrapper.find('.desc-text').text()).toContain(
        'After Oct 10th'
      );
    });

    it('marks relative operators valid when days are zero', async () => {
      const fieldProp = baseField({ show: ['greater_than_in_future'] });
      const wrapper = mountField(fieldProp);
      await nextTick();

      wrapper.vm.form.valueOne = 0;
      wrapper.vm.validate();

      expect(fieldProp.isValid).toBe(true);
    });

    it('handles a missing show array without crashing', async () => {
      expect(() =>
        mountField({
          step: 2,
          name: 'Time Frame',
          isValid: false,
        })
      ).not.toThrow();
    });

    it('wires template change handlers for mixed relative and static modes', async () => {
      const fieldProp = baseField({
        show: [
          'within_the_next',
          'within_the_last',
          'before',
          'between',
          'all_time',
        ],
      });
      const wrapper = mountField(fieldProp);
      await nextTick();

      await findChoicelist(wrapper, 'relative-options').vm.$emit('change');

      wrapper.vm.showTimeType = 'relative';
      wrapper.vm.form.selectedOption = 'within_the_next';
      await nextTick();
      await findChoicelist(wrapper, 'relative-today-options').vm.$emit(
        'change',
        'within_the_next'
      );
      await wrapper
        .findComponent({ name: 'ApolloNumberInput' })
        .vm.$emit('change');

      wrapper.vm.form.selectedOption = 'within_the_last';
      await nextTick();
      await findChoicelist(wrapper, 'relative-past-options').vm.$emit(
        'change',
        'within_the_last'
      );
      await wrapper
        .findComponent({ name: 'ApolloNumberInput' })
        .vm.$emit('change');

      wrapper.vm.showTimeType = 'static';
      wrapper.vm.form.selectedOption = 'before';
      await nextTick();
      await findChoicelist(wrapper, 'static-options').vm.$emit(
        'change',
        'before'
      );
      await wrapper
        .findComponent({ name: 'ApolloInputDate' })
        .vm.$emit('change');

      wrapper.vm.form.selectedOption = 'between';
      await nextTick();
      await wrapper
        .findComponent({ name: 'ApolloInputDate' })
        .vm.$emit('change');
    });

    it('exercises template render paths through real apollo child components', async () => {
      const fieldProp = baseField({
        show: [
          'within_the_next',
          'within_the_last',
          'before',
          'between',
          'all_time',
        ],
      });

      const wrapper = mount(TimeFrameField, {
        props: { fieldProp },
        global: {
          ...baseGlobal,
          stubs: {
            ...baseGlobal.stubs,
            BBForm: { template: '<div><slot /></div>' },
            BBFormItem: { template: '<div><slot /></div>' },
            transition: { template: '<div><slot /></div>' },
          },
        },
      });
      await nextTick();

      wrapper.vm.showTimeType = 'relative';
      wrapper.vm.form.selectedOption = 'within_the_next';
      await nextTick();

      wrapper.findAllComponents({ name: 'ApolloChoicelist' }).forEach((c) => {
        c.vm.$emit('change', c.props('choices')?.[0]?.value);
      });

      wrapper.vm.form.selectedOption = 'within_the_last';
      await nextTick();
      wrapper.findAllComponents({ name: 'ApolloNumberInput' }).forEach((c) => {
        c.vm.$emit('change');
      });

      wrapper.vm.showTimeType = 'static';
      wrapper.vm.form.selectedOption = 'before';
      await nextTick();
      wrapper.findAllComponents({ name: 'ApolloInputDate' }).forEach((c) => {
        c.vm.$emit('change');
      });

      wrapper.vm.form.selectedOption = 'between';
      await nextTick();
      wrapper.findAllComponents({ name: 'ApolloInputDate' }).forEach((c) => {
        c.vm.$emit('change');
      });
    });
  });
});
