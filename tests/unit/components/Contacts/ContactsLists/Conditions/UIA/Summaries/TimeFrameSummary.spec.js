import { shallowMount } from '@vue/test-utils';
import TimeFrameSummary from '@/components/Contacts/ContactLists/Conditions/UIA/Summaries/TimeFrameSummary.vue';

describe('TimeFrameSummary', () => {
  const exclusiveOperatorCases = [
    ['less_than_in_future', 7, 'Less than 7 days from now'],
    ['less_than_in_past', 14, 'Less than 14 days ago'],
    ['greater_than_in_future', 30, 'Greater than 30 days from now'],
    ['greater_than_in_past', 5, 'Greater than 5 days ago'],
  ];

  const mountWithStep = (step) =>
    shallowMount(TimeFrameSummary, { propsData: { step } });

  describe('exclusive comparison operators', () => {
    it.each(exclusiveOperatorCases)(
      'renders %s from step.default',
      (option, value, expected) => {
        const wrapper = mountWithStep({
          name: 'Timeframe',
          default: { option, value },
        });

        expect(wrapper.text()).toContain(expected);
      }
    );

    it.each(exclusiveOperatorCases)(
      'renders %s from selected_timeframe fallback',
      (option, value, expected) => {
        const wrapper = mountWithStep({
          name: 'Timeframe',
          selected_timeframe: option,
          selected_value: value,
        });

        expect(wrapper.text()).toContain(expected);
      }
    );
  });

  describe('timeComponent', () => {
    it.each(exclusiveOperatorCases)(
      'formats %s correctly',
      (option, value, expected) => {
        const wrapper = mountWithStep({
          name: 'Timeframe',
          default: { option, value },
        });

        expect(wrapper.vm.timeComponent(option, value)).toBe(expected);
      }
    );
  });
});
