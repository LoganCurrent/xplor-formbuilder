import { render, waitFor, fireEvent } from '@testing-library/vue';
import ApolloChoicelist from '@/components/lib/ApolloChoicelist.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('ApolloChoicelist.vue', () => {
  const renderComponent = (props = {}, mockOverrides = {}) => {
    return render(ApolloChoicelist, {
      ...createDefaultMocks({}, mockOverrides),
      props,
    });
  };

  describe('Apollo component (xpl-choicelist)', () => {
    it('renders xpl-choicelist', async () => {
      renderComponent({
        name: 'test-choicelist',
        choices: [
          { label: 'Choice 1', value: 'choice1' },
          { label: 'Choice 2', value: 'choice2' },
        ],
      });

      await waitFor(() => {
        const choicelist = document.querySelector('xpl-choicelist');
        expect(choicelist).toBeInTheDocument();
      });
    });

    it('passes choices with checked property to xpl-choicelist', async () => {
      renderComponent({
        name: 'test-choicelist',
        choices: [
          { label: 'Choice 1', value: 'choice1' },
          { label: 'Choice 2', value: 'choice2' },
        ],
        modelValue: 'choice2',
      });

      await waitFor(() => {
        const choicelist = document.querySelector('xpl-choicelist');
        expect(choicelist).toBeInTheDocument();
        expect(choicelist.choices).toBeDefined();
        expect(choicelist.choices).toHaveLength(2);
        expect(choicelist.choices[0].checked).toBe(false);
        expect(choicelist.choices[1].checked).toBe(true);
      });
    });

    it('emits correct events when choicelist value changes', async () => {
      const { emitted } = renderComponent({
        name: 'test-choicelist',
        choices: [
          { label: 'Choice 1', value: 'choice1' },
          { label: 'Choice 2', value: 'choice2' },
        ],
        modelValue: 'choice1',
      });

      await waitFor(() => {
        const choicelist = document.querySelector('xpl-choicelist');
        expect(choicelist).toBeInTheDocument();
      });

      const choicelist = document.querySelector('xpl-choicelist');
      const changeEvent = new CustomEvent('choicelistValueChange', {
        detail: 'choice2',
      });

      fireEvent(choicelist, changeEvent);

      expect(emitted().change).toBeTruthy();
      expect(emitted().change[0][0]).toBe('choice2');
      expect(emitted().input).toBeTruthy();
      expect(emitted().input[0][0]).toBe('choice2');
    });

    it('handles boolean values correctly in xpl-choicelist', async () => {
      const { emitted } = renderComponent({
        name: 'test-choicelist',
        choices: [
          { label: 'Yes', value: true },
          { label: 'No', value: false },
        ],
        modelValue: true,
      });

      await waitFor(() => {
        const choicelist = document.querySelector('xpl-choicelist');
        expect(choicelist).toBeInTheDocument();
      });

      const choicelist = document.querySelector('xpl-choicelist');
      const changeEvent = new CustomEvent('choicelistValueChange', {
        detail: 'false',
      });

      fireEvent(choicelist, changeEvent);

      expect(emitted().change).toBeTruthy();
      expect(emitted().change[0][0]).toBe(false);
    });

    it('passes multi prop to xpl-choicelist', async () => {
      renderComponent({
        name: 'test-choicelist',
        choices: [
          { label: 'Choice 1', value: 'choice1' },
          { label: 'Choice 2', value: 'choice2' },
        ],
        multi: true,
      });

      await waitFor(() => {
        const choicelist = document.querySelector('xpl-choicelist');
        expect(choicelist).toBeInTheDocument();
        expect(choicelist).toHaveProperty('multi', true);
      });
    });

    it('passes disabled prop to xpl-choicelist', async () => {
      renderComponent({
        name: 'test-choicelist',
        choices: [
          { label: 'Choice 1', value: 'choice1' },
          { label: 'Choice 2', value: 'choice2' },
        ],
        disabled: true,
      });

      await waitFor(() => {
        const choicelist = document.querySelector('xpl-choicelist');
        expect(choicelist).toBeInTheDocument();
        expect(choicelist).toHaveAttribute('disabled');
      });
    });
  });

  describe('value updates', () => {
    it('updates selection when value prop changes', async () => {
      const { rerender } = renderComponent({
        name: 'test-choicelist',
        choices: [
          { label: 'Choice 1', value: 'choice1' },
          { label: 'Choice 2', value: 'choice2' },
        ],
        modelValue: 'choice1',
      });

      await waitFor(() => {
        const checkedRadio = document.querySelector('xpl-choicelist');
        expect(checkedRadio).toHaveTextContent('Choice 1');
      });

      await rerender({ modelValue: 'choice2' });

      await waitFor(() => {
        const checkedRadio = document.querySelector('xpl-choicelist');
        expect(checkedRadio).toHaveTextContent('Choice 2');
      });
    });
  });

  describe('name attribute', () => {
    it('passes name attribute with nameId to xpl-choicelist', async () => {
      renderComponent({
        name: 'my-choicelist',
        nameId: 'test123',
        choices: [
          { label: 'Choice 1', value: 'choice1' },
          { label: 'Choice 2', value: 'choice2' },
        ],
      });

      await waitFor(() => {
        const choicelist = document.querySelector('xpl-choicelist');
        expect(choicelist).toBeInTheDocument();
        expect(choicelist).toHaveAttribute('name', 'my-choicelist-test123');
      });
    });

    it('generates unique nameId when not provided for xpl-choicelist', async () => {
      renderComponent({
        name: 'auto-id-choicelist',
        choices: [
          { label: 'Choice 1', value: 'choice1' },
          { label: 'Choice 2', value: 'choice2' },
        ],
      });

      await waitFor(() => {
        const choicelist = document.querySelector('xpl-choicelist');
        expect(choicelist).toBeInTheDocument();
        const nameAttr = choicelist.getAttribute('name');
        expect(nameAttr).toMatch(/^auto-id-choicelist-[a-z0-9]+$/);
      });
    });
  });

  describe('number values', () => {
    it('accepts number values in choices', async () => {
      renderComponent({
        name: 'number-choicelist',
        choices: [
          { label: 'One', value: 1 },
          { label: 'Two', value: 2 },
          { label: 'Three', value: 3 },
        ],
        modelValue: 2,
      });

      await waitFor(() => {
        const choicelist = document.querySelector('xpl-choicelist');
        expect(choicelist).toBeInTheDocument();
        expect(choicelist.choices).toBeDefined();
        expect(choicelist.choices).toHaveLength(3);
        expect(choicelist.choices[0].value).toBe(1);
        expect(choicelist.choices[1].value).toBe(2);
        expect(choicelist.choices[2].value).toBe(3);
      });
    });

    it('correctly marks number value as checked', async () => {
      renderComponent({
        name: 'number-choicelist',
        choices: [
          { label: 'One', value: 1 },
          { label: 'Two', value: 2 },
          { label: 'Three', value: 3 },
        ],
        modelValue: 2,
      });

      await waitFor(() => {
        const choicelist = document.querySelector('xpl-choicelist');
        expect(choicelist).toBeInTheDocument();
        expect(choicelist.choices[0].checked).toBe(false);
        expect(choicelist.choices[1].checked).toBe(true);
        expect(choicelist.choices[2].checked).toBe(false);
      });
    });

    it('emits correct number value when xpl-choicelist selection changes', async () => {
      const { emitted } = renderComponent({
        name: 'number-choicelist',
        choices: [
          { label: 'One', value: 1 },
          { label: 'Two', value: 2 },
          { label: 'Three', value: 3 },
        ],
        modelValue: 1,
      });

      await waitFor(() => {
        const choicelist = document.querySelector('xpl-choicelist');
        expect(choicelist).toBeInTheDocument();
      });

      const choicelist = document.querySelector('xpl-choicelist');
      const changeEvent = new CustomEvent('choicelistValueChange', {
        detail: '3',
      });

      fireEvent(choicelist, changeEvent);

      expect(emitted().change).toBeTruthy();
      expect(emitted().change[0][0]).toBe(3);
      expect(emitted().input).toBeTruthy();
      expect(emitted().input[0][0]).toBe(3);
      expect(emitted()['update:modelValue']).toBeTruthy();
      expect(emitted()['update:modelValue'][0][0]).toBe(3);
    });

    it('handles zero as a valid number value', async () => {
      const { emitted } = renderComponent({
        name: 'zero-value-choicelist',
        choices: [
          { label: 'Zero', value: 0 },
          { label: 'One', value: 1 },
          { label: 'Two', value: 2 },
        ],
        modelValue: 1,
      });

      await waitFor(() => {
        const choicelist = document.querySelector('xpl-choicelist');
        expect(choicelist).toBeInTheDocument();
      });

      const choicelist = document.querySelector('xpl-choicelist');
      const changeEvent = new CustomEvent('choicelistValueChange', {
        detail: '0',
      });

      fireEvent(choicelist, changeEvent);

      expect(emitted().change).toBeTruthy();
      expect(emitted().change[0][0]).toBe(0);
    });

    it('handles negative number values', async () => {
      renderComponent({
        name: 'negative-value-choicelist',
        choices: [
          { label: 'Negative One', value: -1 },
          { label: 'Zero', value: 0 },
          { label: 'Positive One', value: 1 },
        ],
        modelValue: -1,
      });

      await waitFor(() => {
        const choicelist = document.querySelector('xpl-choicelist');
        expect(choicelist).toBeInTheDocument();
        expect(choicelist.choices[0].checked).toBe(true);
        expect(choicelist.choices[0].value).toBe(-1);
      });
    });
  });
});
