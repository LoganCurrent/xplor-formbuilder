import { render, fireEvent, waitFor } from '@testing-library/vue';
import ExistenceField from '@/components/ContactsV2/ConditionFields/ExistenceField.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('ExistenceField.vue', () => {
  const createMockSchema = (show = ['is_null', 'is_not_null']) => ({
    name: 'test_field',
    step: 1,
    type: 'existence',
    show,
    external_id: 'field_id',
    default: { option: 'is_null' },
  });

  const createMockValue = (selectedOption = 'is_null') => ({
    step: 1,
    type: 'existence',
    external_id: 'field_id',
    selected_option: selectedOption,
  });

  const renderComponent = (options = {}) => {
    return render(ExistenceField, {
      ...createDefaultMocks(),
      ...options,
    });
  };

  it('renders ApolloSelect with choices filtered by schema.show', async () => {
    const schema = createMockSchema(['is_not_null']);
    const value = createMockValue('is_not_null');

    renderComponent({
      props: { schema, modelValue: value },
    });

    await waitFor(() => {
      const selectElement = document.querySelector('xpl-select');
      expect(selectElement).toBeInTheDocument();
      expect(selectElement.choices).toHaveLength(1);
      expect(selectElement.choices[0].label).toBe('has');
      expect(selectElement.choices[0].value).toBe('is_not_null');
      expect(selectElement.selectedValues).toBe('is_not_null');
    });
  });

  it('shows both has and has not when schema.show includes both operators', async () => {
    const schema = createMockSchema(['is_null', 'is_not_null']);
    const value = createMockValue('is_null');

    renderComponent({
      props: { schema, modelValue: value },
    });

    await waitFor(() => {
      const selectElement = document.querySelector('xpl-select');
      expect(selectElement.choices).toHaveLength(2);
      expect(selectElement.choices[0].label).toBe('has not');
      expect(selectElement.choices[1].label).toBe('has');
      expect(selectElement.selectedValues).toBe('is_null');
    });
  });

  it('emits update:modelValue when selection changes', async () => {
    const schema = createMockSchema(['is_null', 'is_not_null']);
    const value = createMockValue('is_null');
    const updateSpy = jest.fn();

    renderComponent({
      props: { schema, modelValue: value },
      attrs: {
        'onUpdate:modelValue': updateSpy,
      },
    });

    await waitFor(() => {
      expect(document.querySelector('xpl-select')).toBeInTheDocument();
    });

    const selectElement = document.querySelector('xpl-select');
    fireEvent(
      selectElement,
      new CustomEvent('changeEvent', { detail: 'is_not_null' })
    );

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith({
        step: 1,
        type: 'existence',
        external_id: 'field_id',
        selected_option: 'is_not_null',
      });
    });
  });

  it('reflects selected_option when modelValue changes', async () => {
    const schema = createMockSchema(['is_null', 'is_not_null']);
    const initialValue = createMockValue('is_null');

    const { rerender } = renderComponent({
      props: { schema, modelValue: initialValue },
    });

    await waitFor(() => {
      expect(document.querySelector('xpl-select').selectedValues).toBe(
        'is_null'
      );
    });

    await rerender({
      schema: { ...schema, name: 'updated_field' },
      modelValue: createMockValue('is_not_null'),
    });

    await waitFor(() => {
      expect(document.querySelector('xpl-select').selectedValues).toBe(
        'is_not_null'
      );
    });
  });
});
