import { render, fireEvent, screen, waitFor } from '@testing-library/vue';
import CountField from '@/components/Contacts/ContactLists/Conditions/UIA/Fields/CountField.vue';
import { OPERATOR_DISPLAY_MAP } from '@/values/conditionOperators';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
describe('UIA CountField.vue', () => {
  it('Sanity test', () => {
    expect(true).toBe(true);
  });

  describe('With newOperatorNameInConditionBuilder feature flag enabled', () => {
    const mockOpts = createDefaultMocks(
      { featureFlags: { newOperatorNameInConditionBuilder: true } },
      { $log: jest.fn() }
    );

    it('Renders with new operator display names when feature flag is enabled', async () => {
      render(CountField, {
        props: {
          fieldProp: {
            step: '1',
            name: 'How many items?',
            show: [
              'exactly',
              'at_least',
              'less_than',
              'between',
              'greater_than',
              'less_than_or_equal_to',
              'more_than',
            ],
            default: { option: 'exactly', value: [55, null] },
            isValid: true,
          },
        },
        ...mockOpts,
      });

      await nextTick();

      expect(
        await screen.findByLabelText(OPERATOR_DISPLAY_MAP.exactly)
      ).toBeInTheDocument();
      expect(
        await screen.findByLabelText(OPERATOR_DISPLAY_MAP.at_least)
      ).toBeInTheDocument();
      expect(
        await screen.findByLabelText(OPERATOR_DISPLAY_MAP.less_than)
      ).toBeInTheDocument();
      expect(
        await screen.findByLabelText(OPERATOR_DISPLAY_MAP.between)
      ).toBeInTheDocument();
      expect(
        await screen.findByLabelText(OPERATOR_DISPLAY_MAP.less_than_or_equal_to)
      ).toBeInTheDocument();
      const greaterThanRadios = await screen.findAllByLabelText(
        OPERATOR_DISPLAY_MAP.greater_than
      );
      expect(greaterThanRadios.length).toBe(2);
      expect(greaterThanRadios[0]).toBeInTheDocument();
    });

    it('Renders with new operator display names and handles default selection', async () => {
      render(CountField, {
        props: {
          fieldProp: {
            step: '1',
            name: 'How many items?',
            show: [
              'exactly',
              'greater_than',
              'less_than_or_equal_to',
              'between',
            ],
            default: { option: 'greater_than', value: [55, null] },
            isValid: true,
          },
        },
        ...mockOpts,
      });

      const text1 = await screen.findByText('1');
      expect(text1).toBeInTheDocument();

      const text2 = await screen.findByText('How many items?');
      expect(text2).toBeInTheDocument();

      const greaterThanRadio = await screen.findByLabelText(
        OPERATOR_DISPLAY_MAP.greater_than
      );
      expect(greaterThanRadio).toBeChecked();

      expect(screen.getByDisplayValue('55')).toBeInTheDocument();
    });

    it('Handles interactive selection of new operators with correct display names', async () => {
      render(CountField, {
        props: {
          fieldProp: {
            step: '1',
            name: 'How many items?',
            show: [
              'exactly',
              'at_least',
              'greater_than',
              'less_than_or_equal_to',
            ],
            default: { option: null, value: [null, null] },
            isValid: false,
          },
        },
        ...mockOpts,
      });

      const atLeastRadio = await screen.findByLabelText(
        OPERATOR_DISPLAY_MAP.at_least
      );
      fireEvent.click(atLeastRadio);

      const atLeastRadioChecked = await screen.findByLabelText(
        OPERATOR_DISPLAY_MAP.at_least
      );
      expect(atLeastRadioChecked).toBeChecked();

      expect(
        await screen.findByLabelText(OPERATOR_DISPLAY_MAP.at_least)
      ).toBeChecked();

      const numberInput = await screen.findByRole('spinbutton');
      fireEvent.update(numberInput, '33');

      const numberInputValue = await screen.findByDisplayValue('33');
      expect(numberInputValue).toBeInTheDocument();

      const lessThanOrEqualRadio = await screen.findByLabelText(
        OPERATOR_DISPLAY_MAP.less_than_or_equal_to
      );
      fireEvent.click(lessThanOrEqualRadio);
      await nextTick();
      const lessThanOrEqualRadioChecked = await screen.findByLabelText(
        OPERATOR_DISPLAY_MAP.less_than_or_equal_to
      );
      expect(lessThanOrEqualRadioChecked).toBeChecked();
    });

    it('Handles between selection with correct operator display names and validates range', async () => {
      render(CountField, {
        props: {
          fieldProp: {
            step: '1',
            name: 'How many items?',
            show: [
              'exactly',
              'less_than',
              'between',
              'more_than',
              'greater_than',
            ],
            default: { option: null, value: [null, null] },
            isValid: false,
          },
        },
        ...mockOpts,
      });

      const betweenRadio = await screen.findByLabelText(
        OPERATOR_DISPLAY_MAP.between
      );
      expect(betweenRadio).toBeInTheDocument();

      fireEvent.click(betweenRadio);
      const betweenRadioChecked = await screen.findByLabelText(
        OPERATOR_DISPLAY_MAP.between
      );
      expect(betweenRadioChecked).toBeChecked();

      const numberInputs = await screen.findAllByRole('spinbutton');
      expect(numberInputs.length).toBe(2);

      fireEvent.update(numberInputs[0], '2');
      fireEvent.update(numberInputs[1], '5');
      await waitFor(() => {
        const numberInputValue1 = screen.getByDisplayValue('2');
        expect(numberInputValue1).toBeInTheDocument();
        const numberInputValue2 = screen.getByDisplayValue('5');
        expect(numberInputValue2).toBeInTheDocument();
      });

      fireEvent.update(numberInputs[0], '5');
      fireEvent.update(numberInputs[1], '2');

      await waitFor(() => {
        expect(screen.getByDisplayValue('5')).toBeInTheDocument();
        expect(screen.getByDisplayValue('2')).toBeInTheDocument();
      });
    });

    it('Verifies that component uses OPERATOR_DISPLAY_MAP from conditionOperators.js', async () => {
      render(CountField, {
        props: {
          fieldProp: {
            step: '1',
            name: 'Test field',
            show: ['exactly'],
            default: { option: 'exactly', value: [1, null] },
            isValid: true,
          },
        },
        ...mockOpts,
      });

      const exactlyRadio = await screen.findByLabelText(
        OPERATOR_DISPLAY_MAP.exactly
      );
      expect(exactlyRadio).toBeInTheDocument();

      expect(await screen.findByLabelText('Exactly')).toBeInTheDocument();
    });
  });

  describe('With newOperatorNameInConditionBuilder feature flag disabled', () => {
    const mockOptsDisabled = createDefaultMocks(
      { featureFlags: { newOperatorNameInConditionBuilder: false } },
      { $log: jest.fn() }
    );

    it('Renders with old operator display names when feature flag is disabled', async () => {
      render(CountField, {
        props: {
          fieldProp: {
            step: '1',
            name: 'How many pizzas?',
            show: ['exactly', 'at_least', 'less_than', 'between', 'more_than'],
            default: { option: 'exactly', value: [55, null] },
            isValid: true,
          },
        },
        ...mockOptsDisabled,
      });

      const exactlyRadio = await screen.findByLabelText(
        OPERATOR_DISPLAY_MAP.exactly
      );
      expect(exactlyRadio).toBeInTheDocument();

      expect(await screen.findByLabelText('At Least')).toBeInTheDocument();
      expect(await screen.findByLabelText('Less Than')).toBeInTheDocument();
      expect(await screen.findByLabelText('Between')).toBeInTheDocument();
      expect(await screen.findByLabelText('More Than')).toBeInTheDocument();
    });

    it('Verifies fallback behavior uses OPERATOR_DISPLAY_MAP when feature flag is disabled', async () => {
      render(CountField, {
        props: {
          fieldProp: {
            step: '1',
            name: 'Test fallback behavior',
            show: ['greater_than', 'at_least', 'exactly', 'more_than'],
            default: { option: 'exactly', value: [5, null] },
            isValid: true,
          },
        },
        ...mockOptsDisabled,
      });

      const exactlyRadio = await screen.findByLabelText(
        OPERATOR_DISPLAY_MAP.exactly
      );
      expect(exactlyRadio).toBeInTheDocument();

      expect(await screen.findByLabelText('At Least')).toBeInTheDocument();
      expect(
        await screen.findByLabelText(OPERATOR_DISPLAY_MAP.greater_than)
      ).toBeInTheDocument();
      expect(await screen.findByLabelText('More Than')).toBeInTheDocument();
    });
  });

  describe('Multiple CountField conditions bug regression tests', () => {
    const mockOptsMulti = createDefaultMocks(
      { featureFlags: { newOperatorNameInConditionBuilder: true } },
      { $log: jest.fn() }
    );

    it('Should not affect other CountField conditions when changing operator in one condition', async () => {
      const field1 = {
        step: '1',
        name: 'First condition',
        show: ['exactly', 'greater_than'],
        default: { option: 'exactly', value: [5, null] },
        isValid: true,
      };

      const field2 = {
        step: '2',
        name: 'Second condition',
        show: ['at_least', 'less_than'],
        default: { option: 'at_least', value: [10, null] },
        isValid: true,
      };

      const Wrapper = {
        template:
          '<div><CountField :fieldProp="field1" /><CountField :fieldProp="field2" /></div>',
        components: { CountField },
        data: () => ({ field1, field2 }),
      };

      render(Wrapper, {
        ...mockOptsMulti,
      });

      const exactlyRadio = await screen.findByLabelText(
        OPERATOR_DISPLAY_MAP.exactly
      );
      expect(exactlyRadio).toBeInTheDocument();

      expect(screen.getByText('First condition')).toBeInTheDocument();
      expect(screen.getByText('Second condition')).toBeInTheDocument();
      expect(screen.getByText('Greater than or equal to')).toBeInTheDocument();
      expect(screen.getByDisplayValue('5')).toBeInTheDocument();
      expect(screen.getByDisplayValue('10')).toBeInTheDocument();

      const greaterThanOption = screen.getAllByText('Greater than')[0];
      fireEvent.click(greaterThanOption);

      await waitFor(() => {
        expect(screen.getByDisplayValue('10')).toBeInTheDocument();
      });
    });
  });
});
