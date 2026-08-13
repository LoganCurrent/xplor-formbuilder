import { render, fireEvent, waitFor } from '@testing-library/vue';
import SelectField from '@/components/ContactsV2/ConditionFields/SelectField.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('SelectField.vue', () => {
  const createMockSchema = (options = []) => ({
    name: 'test_field',
    step: 1,
    type: 'radio',
    options,
    external_id: 'field_id',
  });

  const createMockValue = (selectedOption = null) => ({
    step: 1,
    type: 'radio',
    external_id: 'field_id',
    selected_option: selectedOption,
  });

  const mockOptions = [
    {
      value: 1,
      option_id: 1,
      display_name: 'Option 1',
    },
    {
      value: 2,
      option_id: 2,
      display_name: 'Option 2',
    },
    {
      value: 3,
      option_id: 3,
      display_name: 'Option 3',
    },
  ];

  const renderComponent = (options = {}) => {
    return render(SelectField, {
      ...createDefaultMocks(),
      ...options,
    });
  };

  describe('Basic Rendering', () => {
    it('renders without crashing with required props', async () => {
      const schema = createMockSchema(mockOptions);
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
    });
  });

  describe('Choices Computation', () => {
    it('maps schema options to choices format correctly', async () => {
      const schema = createMockSchema(mockOptions);
      const value = createMockValue();

      renderComponent({
        props: {
          schema,
          modelValue: value,
        },
      });

      // Wait for component to mount and choices to be set
      await waitFor(() => {
        const selectElement = document.querySelector('xpl-select');
        expect(selectElement).toBeInTheDocument();

        // Check that choices were set correctly (ApolloSelect adds extra properties)
        const choices = selectElement.choices;
        expect(choices).toHaveLength(3);
        expect(choices[0].label).toBe('Option 1');
        expect(choices[1].label).toBe('Option 2');
        expect(choices[2].label).toBe('Option 3');
      });
    });

    it('handles empty options array gracefully', async () => {
      const schema = createMockSchema([]);
      const value = createMockValue();

      const { container } = renderComponent({
        props: {
          schema,
          modelValue: value,
        },
      });

      await waitFor(() => {
        const selectElement = container.querySelector('xpl-select');
        expect(selectElement).toBeInTheDocument();
        expect(selectElement.choices).toEqual([]);
      });
    });
  });

  describe('Default selected option', () => {
    it('returns selected_option display_name when available', async () => {
      const selectedOption = mockOptions[1]; // Option 2
      const schema = createMockSchema(mockOptions);
      const value = createMockValue(selectedOption);

      renderComponent({
        props: {
          schema,
          modelValue: value,
        },
      });

      await waitFor(() => {
        const selectElement = document.querySelector('xpl-select');
        expect(selectElement.selectedValues).toBe('Option 2');
      });
    });

    it('falls back to first option when no selected_option', async () => {
      const schema = createMockSchema(mockOptions);
      const value = createMockValue(); // No selected_option

      renderComponent({
        props: {
          schema,
          modelValue: value,
        },
      });

      await waitFor(() => {
        const selectElement = document.querySelector('xpl-select');
        expect(selectElement.selectedValues).toBe('Option 1');
      });
    });
  });

  describe('Reactivity and Props Changes', () => {
    it('emits input event with correct data when selection changes', async () => {
      const schema = createMockSchema(mockOptions);
      const value = createMockValue();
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

      // Wait for component to mount
      await waitFor(() => {
        const selectElement = document.querySelector('xpl-select');
        expect(selectElement).toBeInTheDocument();
      });

      // Simulate selection change by triggering the selectChange event
      const selectElement = document.querySelector('xpl-select');
      const changeEvent = new CustomEvent('changeEvent', {
        detail: 'Option 2',
      });

      fireEvent(selectElement, changeEvent);

      await waitFor(() => {
        expect(inputSpy).toHaveBeenCalledWith({
          step: 1,
          type: 'radio',
          external_id: 'field_id',
          selected_option: mockOptions[1], // Option 2
        });
      });
    });

    it('updates choices when schema options change', async () => {
      const initialOptions = [mockOptions[0]];
      const initialSchema = createMockSchema(initialOptions);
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

      // Update schema with more options - create new objects to avoid Vue test-utils warning
      const updatedSchema = {
        ...createMockSchema(mockOptions),
        name: 'updated_test_field', // Make it different to trigger reactivity
      };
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

    it('updates selected value when value prop changes', async () => {
      const schema = createMockSchema(mockOptions);
      const initialValue = createMockValue(mockOptions[0]);

      const { rerender } = renderComponent({
        props: {
          schema,
          modelValue: initialValue,
        },
      });

      // Initial state
      await waitFor(() => {
        const selectElement = document.querySelector('xpl-select');
        expect(selectElement.selectedValues).toBe('Option 1');
      });

      // Update value - create new objects to avoid Vue test-utils warning
      const updatedValue = createMockValue(mockOptions[2]);
      const updatedSchema = { ...schema, name: 'updated_test_field' };

      await rerender({
        schema: updatedSchema,
        modelValue: updatedValue,
      });

      await waitFor(() => {
        const selectElement = document.querySelector('xpl-select');
        expect(selectElement.selectedValues).toBe('Option 3');
      });
    });
  });

  describe('Edge Cases and Error Handling', () => {
    it('handles schema with undefined options gracefully', async () => {
      const schema = { ...createMockSchema(), options: undefined };
      const value = createMockValue();

      const { container } = renderComponent({
        props: {
          schema,
          modelValue: value,
        },
      });

      await waitFor(() => {
        const selectElement = container.querySelector('xpl-select');
        expect(selectElement).toBeInTheDocument();
        expect(selectElement.choices).toEqual([]);
      });
    });
  });
});
