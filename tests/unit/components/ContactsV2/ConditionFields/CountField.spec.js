import { render, fireEvent, waitFor } from '@testing-library/vue';
import CountFields from '@/components/ContactsV2/ConditionFields/CountField.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('CountFields.vue', () => {
  const createMockSchema = (
    showOptions = ['at_least', 'exactly', 'less_than', 'between']
  ) => ({
    name: 'QAVisitCount',
    show: showOptions,
    step: 1,
    type: 'count',
    default: {
      value: ['1', '5'],
      option: 'between',
    },
    external_id: 'location_id',
  });

  const createMockValue = (
    selectedOption = 'exactly',
    selectedValue = ['1']
  ) => ({
    type: 'count',
    step: 1,
    external_id: 'location_id',
    selected_option: selectedOption,
    selected_value: selectedValue,
  });

  const defaultShowOptions = ['at_least', 'exactly', 'less_than', 'between'];

  const renderComponent = (options = {}) => {
    return render(CountFields, {
      ...createDefaultMocks(),
      ...options,
    });
  };

  describe('Basic Rendering', () => {
    it('renders without crashing with required props', async () => {
      const schema = createMockSchema();
      const value = createMockValue();

      const { container } = renderComponent({
        props: {
          schema,
          modelValue: value,
        },
      });

      expect(container).toBeInTheDocument();

      // Should render ApolloSelect component
      const selectElement = container.querySelector('xpl-select');
      expect(selectElement).toBeInTheDocument();

      // Should render at least one ApolloInput component
      const inputElements = container.querySelectorAll('xpl-input');
      expect(inputElements.length).toBeGreaterThanOrEqual(1);
    });

    it('renders two input fields when "between" option is selected', async () => {
      const schema = createMockSchema();
      const value = createMockValue('between', ['1', '5']);

      const { container } = renderComponent({
        props: {
          schema,
          modelValue: value,
        },
      });

      // Should render two ApolloInput components for "between" option
      const inputElements = container.querySelectorAll('xpl-input');
      expect(inputElements).toHaveLength(2);

      // Should show "and" text between inputs
      const andText = container.querySelector('.count-field-container span');
      expect(andText).toBeInTheDocument();
      expect(andText.textContent).toBe('and');
    });

    it('renders only one input field when non-between option is selected', async () => {
      const schema = createMockSchema();
      const value = createMockValue('exactly', ['5']);

      const { container } = renderComponent({
        props: {
          schema,
          modelValue: value,
        },
      });

      // Should render only one ApolloInput component
      const inputElements = container.querySelectorAll('xpl-input');
      expect(inputElements).toHaveLength(1);

      // Should not show "and" text
      const andText = container.querySelector('.count-text span');
      expect(andText).not.toBeInTheDocument();
    });
  });

  describe('Choices Computation', () => {
    it('maps schema show options to choices format correctly', async () => {
      const schema = createMockSchema(['at_least', 'exactly']);
      const value = createMockValue();

      renderComponent({
        props: {
          schema,
          modelValue: value,
        },
      });

      await waitFor(() => {
        const selectElement = document.querySelector('xpl-select');
        expect(selectElement).toBeInTheDocument();

        const choices = selectElement.choices;
        expect(choices).toHaveLength(2);
        expect(choices[0].label).toBe('greater than or equal to');
        expect(choices[1].label).toBe('exactly');
      });
    });

    it('handles all available option types correctly', async () => {
      const schema = createMockSchema(defaultShowOptions);
      const value = createMockValue();

      renderComponent({
        props: {
          schema,
          modelValue: value,
        },
      });

      await waitFor(() => {
        const selectElement = document.querySelector('xpl-select');
        const choices = selectElement.choices;

        expect(choices).toHaveLength(4);
        expect(choices[0].label).toBe('greater than or equal to'); // at_least
        expect(choices[1].label).toBe('exactly'); // exactly
        expect(choices[2].label).toBe('less than'); // less_than
        expect(choices[3].label).toBe('between'); // between
      });
    });

    it('handles empty show options array', async () => {
      const schema = createMockSchema([]);
      const value = createMockValue();

      renderComponent({
        props: {
          schema,
          modelValue: value,
        },
      });

      await waitFor(() => {
        const selectElement = document.querySelector('xpl-select');
        const choices = selectElement.choices;
        expect(choices).toHaveLength(0);
      });
    });
  });

  describe('Default selected option and values', () => {
    it('displays correct selected option and value for single value options', async () => {
      const schema = createMockSchema();
      const value = createMockValue('exactly', ['10']);

      renderComponent({
        props: {
          schema,
          modelValue: value,
        },
      });

      await waitFor(() => {
        const selectElement = document.querySelector('xpl-select');
        expect(selectElement.selectedValues).toBe('exactly');

        const inputElement = document.querySelector('xpl-input');
        expect(inputElement.value).toBe('10');
      });
    });

    it('displays correct selected option and values for between option', async () => {
      const schema = createMockSchema();
      const value = createMockValue('between', ['5', '15']);

      renderComponent({
        props: {
          schema,
          modelValue: value,
        },
      });

      await waitFor(() => {
        const selectElement = document.querySelector('xpl-select');
        expect(selectElement.selectedValues).toBe('between');

        const inputElements = document.querySelectorAll('xpl-input');
        expect(inputElements[0].value).toBe('5');
        expect(inputElements[1].value).toBe('15');
      });
    });
  });

  describe('Reactivity and Props Changes', () => {
    it('updates choices when schema show options change', async () => {
      const initialSchema = createMockSchema(['exactly']);
      const value = createMockValue();

      const { rerender } = renderComponent({
        props: {
          schema: initialSchema,
          modelValue: value,
        },
      });

      // Initial state
      await waitFor(() => {
        const selectElement = document.querySelector('xpl-select');
        expect(selectElement.choices).toHaveLength(1);
      });

      // Update schema with more options
      const updatedSchema = createMockSchema([
        'exactly',
        'between',
        'at_least',
      ]);
      const updatedValue = { ...value };

      await rerender({
        schema: updatedSchema,
        modelValue: updatedValue,
      });

      await waitFor(() => {
        const selectElement = document.querySelector('xpl-select');
        expect(selectElement.choices).toHaveLength(3);
      });
    });

    it('emits input event with correct data when select option changes from single to between', async () => {
      const schema = createMockSchema();
      const value = createMockValue('exactly', ['5']);
      const inputSpy = jest.fn();

      renderComponent({
        props: {
          schema,
          modelValue: value,
        },
        attrs: {
          onInput: inputSpy,
        },
      });

      await waitFor(() => {
        const selectElement = document.querySelector('xpl-select');
        expect(selectElement).toBeInTheDocument();
      });

      // Simulate selection change to 'between'
      const selectElement = document.querySelector('xpl-select');
      const changeEvent = new CustomEvent('changeEvent', {
        detail: 'between',
      });

      fireEvent(selectElement, changeEvent);

      await waitFor(() => {
        expect(inputSpy).toHaveBeenCalledWith({
          type: 'count',
          step: 1,
          external_id: 'location_id',
          selected_option: 'between',
          selected_value: [5, 6], // Default increment for between
        });
      });
    });

    it('emits input event with correct data when select option changes from between to single', async () => {
      const schema = createMockSchema();
      const value = createMockValue('between', ['5', '10']);
      const inputSpy = jest.fn();

      renderComponent({
        props: {
          schema,
          modelValue: value,
        },
        attrs: {
          onInput: inputSpy,
        },
      });

      await waitFor(() => {
        const selectElement = document.querySelector('xpl-select');
        expect(selectElement).toBeInTheDocument();
      });

      // Simulate selection change to 'exactly'
      const selectElement = document.querySelector('xpl-select');
      const changeEvent = new CustomEvent('changeEvent', {
        detail: 'exactly',
      });

      fireEvent(selectElement, changeEvent);

      await waitFor(() => {
        expect(inputSpy).toHaveBeenCalledWith({
          type: 'count',
          step: 1,
          external_id: 'location_id',
          selected_option: 'exactly',
          selected_value: [5], // Takes first value only
        });
      });
    });

    it('emits input event when first input value changes', async () => {
      const schema = createMockSchema();
      const value = createMockValue('exactly', ['5']);
      const inputSpy = jest.fn();

      renderComponent({
        props: {
          schema,
          modelValue: value,
        },
        attrs: {
          onInput: inputSpy,
        },
      });

      await waitFor(() => {
        const inputElement = document.querySelector('xpl-input');
        expect(inputElement).toBeInTheDocument();
      });

      // Wait for the native input and xpl-input to be ready
      let xplInput;
      let nativeInput;
      await waitFor(() => {
        xplInput = document.querySelector('xpl-input');
        nativeInput = xplInput.querySelector('input[type="number"]');
        expect(nativeInput).toBeInTheDocument();
      });

      // Trigger valueChange event on xpl-input (this is what ApolloInput listens for)
      const valueChangeEvent = new CustomEvent('valueChange', {
        detail: '15',
        bubbles: true,
      });
      fireEvent(xplInput, valueChangeEvent);

      await waitFor(() => {
        expect(inputSpy).toHaveBeenCalledWith({
          type: 'count',
          step: 1,
          external_id: 'location_id',
          selected_option: 'exactly',
          selected_value: [15],
        });
      });
    });

    it('emits input event when second input value changes in between mode', async () => {
      const schema = createMockSchema();
      const value = createMockValue('between', ['5', '10']);
      const inputSpy = jest.fn();

      renderComponent({
        props: {
          schema,
          modelValue: value,
        },
        attrs: {
          onInput: inputSpy,
        },
      });

      await waitFor(() => {
        const inputElements = document.querySelectorAll('xpl-input');
        expect(inputElements).toHaveLength(2);
      });

      // Wait for and get the xpl-input elements
      let xplInputs;
      await waitFor(() => {
        xplInputs = document.querySelectorAll('xpl-input');
        expect(xplInputs).toHaveLength(2);
      });

      // Trigger valueChange event on second xpl-input (this is what ApolloInput listens for)
      const valueChangeEvent = new CustomEvent('valueChange', {
        detail: '20',
        bubbles: true,
      });
      fireEvent(xplInputs[1], valueChangeEvent);

      await waitFor(() => {
        expect(inputSpy).toHaveBeenCalledWith({
          type: 'count',
          step: 1,
          external_id: 'location_id',
          selected_option: 'between',
          selected_value: [5, 20],
        });
      });
    });
  });

  describe('Edge Cases and Error Handling', () => {
    it('handles numeric string conversion correctly', async () => {
      const schema = createMockSchema();
      const value = createMockValue('exactly', ['5']);
      const inputSpy = jest.fn();

      renderComponent({
        props: {
          schema,
          modelValue: value,
        },
        attrs: {
          onInput: inputSpy,
        },
      });

      await waitFor(() => {
        const inputElement = document.querySelector('xpl-input');
        expect(inputElement).toBeInTheDocument();
      });

      // Wait for the xpl-input to be ready
      let xplInput;
      await waitFor(() => {
        xplInput = document.querySelector('xpl-input');
        expect(xplInput).toBeInTheDocument();
      });

      // Trigger valueChange event on xpl-input (this is what ApolloInput listens for)
      const valueChangeEvent = new CustomEvent('valueChange', {
        detail: '25',
        bubbles: true,
      });
      fireEvent(xplInput, valueChangeEvent);

      await waitFor(() => {
        expect(inputSpy).toHaveBeenCalledWith({
          type: 'count',
          step: 1,
          external_id: 'location_id',
          selected_option: 'exactly',
          selected_value: [25], // Should be converted to number
        });
      });
    });

    it('handles empty selected_value array', async () => {
      const schema = createMockSchema();
      const value = createMockValue('exactly', []);

      const { container } = renderComponent({
        props: {
          schema,
          modelValue: value,
        },
      });

      expect(container).toBeInTheDocument();

      await waitFor(() => {
        const inputElement = document.querySelector('xpl-input');
        expect(inputElement).toBeInTheDocument();
        // Should handle undefined/empty gracefully
      });
    });

    it('handles unknown selected_option gracefully', async () => {
      const schema = createMockSchema();
      const value = createMockValue('unknown_option', ['5']);

      const { container } = renderComponent({
        props: {
          schema,
          modelValue: value,
        },
      });

      expect(container).toBeInTheDocument();

      await waitFor(() => {
        const selectElement = document.querySelector('xpl-select');
        // Should not crash when option is not in optionsMap
        expect(selectElement).toBeInTheDocument();
      });
    });
  });
});
