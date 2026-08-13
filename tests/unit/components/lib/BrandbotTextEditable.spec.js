import { render, screen, fireEvent, waitFor } from '@testing-library/vue';
import BrandbotTextEditable from '@/components/lib/BrandbotTextEditable.vue';

describe('BrandbotTextEditable.vue', () => {
  const defaultProps = {
    modelValue: 'Test value',
    placeholder: 'Click to edit',
    minLength: 3,
    maxLength: 150,
    editIconAlwaysVisible: false,
  };

  let onSave;

  beforeEach(() => {
    onSave = jest.fn();
  });

  /** xpl-button uses disabled="false"|"true"; inner <button> can still look disabled to jsdom. */
  const saveHostDisabled = () =>
    screen.getByText('Save').closest('xpl-button')?.getAttribute('disabled');

  const renderComponent = (props = {}) => {
    return render(BrandbotTextEditable, {
      props: { ...defaultProps, ...props },
      stubs: ['xpl-icon'],
      attrs: {
        onOnSave: onSave,
      },
    });
  };

  describe('Display Mode', () => {
    it('renders the component in display mode by default', () => {
      renderComponent();

      expect(screen.getByText('Test value')).toBeInTheDocument();
      expect(screen.getByTestId('pencil-icon')).toBeInTheDocument();
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    });

    it('displays placeholder when value is empty', () => {
      renderComponent({ modelValue: '' });

      expect(screen.getByText('Click to edit')).toBeInTheDocument();
    });

    it('displays custom placeholder when provided', () => {
      renderComponent({ modelValue: '', placeholder: 'Enter text here' });

      expect(screen.getByText('Enter text here')).toBeInTheDocument();
    });

    it('shows edit icon with display-on-hover class when editIconAlwaysVisible is false and value exists', () => {
      renderComponent({
        modelValue: 'Test value',
        editIconAlwaysVisible: false,
      });

      const icon = screen.getByTestId('pencil-icon');
      expect(icon).toHaveClass('display-on-hover');
    });

    it('shows edit icon without display-on-hover class when editIconAlwaysVisible is true', () => {
      renderComponent({
        modelValue: 'Test value',
        editIconAlwaysVisible: true,
      });

      const icon = screen.getByTestId('pencil-icon');
      expect(icon).not.toHaveClass('display-on-hover');
    });

    it('shows edit icon without display-on-hover class when value is empty', () => {
      renderComponent({ modelValue: '', editIconAlwaysVisible: false });

      const icon = screen.getByTestId('pencil-icon');
      expect(icon).not.toHaveClass('display-on-hover');
    });
  });

  describe('Editing Mode', () => {
    it('enters editing mode when display container is clicked', async () => {
      renderComponent();

      const displayContainer = screen.getByText('Test value').parentElement;
      await fireEvent.click(displayContainer);

      expect(screen.getByRole('textbox')).toBeInTheDocument();
      expect(screen.getByText('Cancel')).toBeInTheDocument();
      expect(screen.getByText('Save')).toBeInTheDocument();
      expect(screen.queryByText('Test value')).not.toBeInTheDocument();
    });

    it('focuses and selects input text when entering editing mode', async () => {
      renderComponent();

      const displayContainer = screen.getByText('Test value').parentElement;
      await fireEvent.click(displayContainer);

      const input = screen.getByRole('textbox');
      expect(input).toHaveFocus();
      expect(input.value).toBe('Test value');
    });

    it('initializes input with current prop value', async () => {
      renderComponent({ modelValue: 'Initial text' });

      const displayContainer = screen.getByText('Initial text').parentElement;
      await fireEvent.click(displayContainer);

      const input = screen.getByRole('textbox');
      expect(input.value).toBe('Initial text');
    });

    it('initializes input with empty string when value is null/undefined', async () => {
      renderComponent({ modelValue: null });

      const displayContainer = screen.getByText('Click to edit').parentElement;
      await fireEvent.click(displayContainer);

      const input = screen.getByRole('textbox');
      expect(input.value).toBe('');
    });

    it('sets input minlength and maxlength attributes', async () => {
      renderComponent({ minLength: 5, maxLength: 100 });

      const displayContainer = screen.getByText('Test value').parentElement;
      await fireEvent.click(displayContainer);

      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('minlength', '5');
      expect(input).toHaveAttribute('maxlength', '100');
    });
  });

  describe('User Interactions', () => {
    it('cancels editing when Cancel button is clicked', async () => {
      renderComponent();

      // Enter editing mode
      const displayContainer = screen.getByText('Test value').parentElement;
      await fireEvent.click(displayContainer);

      // Modify input
      const input = screen.getByRole('textbox');
      await fireEvent.update(input, 'Modified text');

      // Cancel editing
      const cancelButton = screen.getByText('Cancel');
      await fireEvent.click(cancelButton);

      // Should return to display mode with original value
      expect(screen.getByText('Test value')).toBeInTheDocument();
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    });

    it('saves changes when Save button is clicked with valid input', async () => {
      renderComponent();

      // Enter editing mode
      const displayContainer = screen.getByText('Test value').parentElement;
      await fireEvent.click(displayContainer);

      // Modify input
      const input = screen.getByRole('textbox');
      await fireEvent.update(input, 'New valid text');

      // Save changes
      const saveButton = screen.getByText('Save');
      await fireEvent.click(saveButton);

      // Should emit onSave event and return to display mode
      expect(onSave).toHaveBeenCalledWith('New valid text');
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    });

    it('does not save when Save button is clicked with invalid input', async () => {
      renderComponent({ minLength: 5 });

      // Enter editing mode
      const displayContainer = screen.getByText('Test value').parentElement;
      await fireEvent.click(displayContainer);

      // Set invalid input (too short)
      const input = screen.getByRole('textbox');
      await fireEvent.update(input, 'Hi');

      // Try to save
      const saveButton = screen.getByText('Save');
      await fireEvent.click(saveButton);

      // Should not emit onSave and stay in editing mode
      expect(onSave).not.toHaveBeenCalled();
      expect(screen.getByRole('textbox')).toBeInTheDocument();
    });

    it('finishes editing when Enter key is pressed with valid input', async () => {
      renderComponent();

      // Enter editing mode
      const displayContainer = screen.getByText('Test value').parentElement;
      await fireEvent.click(displayContainer);

      // Modify input and press Enter
      const input = screen.getByRole('textbox');
      await fireEvent.update(input, 'Enter key text');
      await fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' });

      // Should emit onSave event and return to display mode
      expect(onSave).toHaveBeenCalledWith('Enter key text');
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    });

    it('cancels editing when Escape key is pressed', async () => {
      renderComponent();

      // Enter editing mode
      const displayContainer = screen.getByText('Test value').parentElement;
      await fireEvent.click(displayContainer);

      // Modify input and press Escape
      const input = screen.getByRole('textbox');
      await fireEvent.update(input, 'Modified text');
      await fireEvent.keyDown(input, { key: 'Escape', code: 'Escape' });

      // Should return to display mode with original value
      expect(screen.getByText('Test value')).toBeInTheDocument();
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    });

    it('cancels editing on blur when input is invalid', async () => {
      renderComponent({ minLength: 10 });

      // Enter editing mode
      const displayContainer = screen.getByText('Test value').parentElement;
      await fireEvent.click(displayContainer);

      // Set invalid input (too short) and blur
      const input = screen.getByRole('textbox');
      await fireEvent.update(input, 'Short');
      await fireEvent.blur(input);

      // Should return to display mode with original value
      await waitFor(() => {
        expect(screen.getByText('Test value')).toBeInTheDocument();
        expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
      });
    });

    it('does not cancel editing on blur when input is valid', async () => {
      renderComponent({ minLength: 3 });

      // Enter editing mode
      const displayContainer = screen.getByText('Test value').parentElement;
      await fireEvent.click(displayContainer);

      // Set valid input and blur
      const input = screen.getByRole('textbox');
      await fireEvent.update(input, 'Valid text');
      await fireEvent.blur(input);

      // Should stay in editing mode
      expect(screen.getByRole('textbox')).toBeInTheDocument();
      expect(screen.queryByText('Test value')).not.toBeInTheDocument();
    });
  });

  describe('Validation', () => {
    it('disables Save button when input is too short', async () => {
      renderComponent({ minLength: 5 });

      // Enter editing mode
      const displayContainer = screen.getByText('Test value').parentElement;
      await fireEvent.click(displayContainer);

      // Set too short input
      const input = screen.getByRole('textbox');
      await fireEvent.update(input, 'Hi');

      expect(saveHostDisabled()).toBe('true');
    });

    it('disables Save button when input is too long', async () => {
      renderComponent({ maxLength: 5 });

      // Enter editing mode
      const displayContainer = screen.getByText('Test value').parentElement;
      await fireEvent.click(displayContainer);

      // Set too long input
      const input = screen.getByRole('textbox');
      await fireEvent.update(input, 'This text is too long');

      expect(saveHostDisabled()).toBe('true');
    });

    it('enables Save button when input length is valid', async () => {
      renderComponent({ minLength: 3, maxLength: 10 });

      // Enter editing mode
      const displayContainer = screen.getByText('Test value').parentElement;
      await fireEvent.click(displayContainer);

      // Set valid length input
      const input = screen.getByRole('textbox');
      await fireEvent.update(input, 'Valid');

      await waitFor(() => {
        expect(saveHostDisabled()).toBeFalsy();
      });
    });

    it('treats maxLength as exclusive (< maxLength)', async () => {
      renderComponent({ minLength: 1, maxLength: 5 });

      // Enter editing mode
      const displayContainer = screen.getByText('Test value').parentElement;
      await fireEvent.click(displayContainer);

      const input = screen.getByRole('textbox');

      // Test exactly maxLength (should be invalid)
      await fireEvent.update(input, '12345');
      await waitFor(() => {
        expect(saveHostDisabled()).toBe('true');
      });

      // Test one less than maxLength (should be valid)
      await fireEvent.update(input, '1234');
      await waitFor(() => {
        expect(saveHostDisabled()).toBeFalsy();
      });
    });
  });

  describe('Event Emissions', () => {
    it('emits onSave event only when text has changed', async () => {
      renderComponent();

      // Enter editing mode
      const displayContainer = screen.getByText('Test value').parentElement;
      await fireEvent.click(displayContainer);

      // Save without changing text
      const saveButton = screen.getByText('Save');
      await fireEvent.click(saveButton);

      // Should not emit onSave
      expect(onSave).not.toHaveBeenCalled();
    });

    it('emits onSave event with new value when text has changed', async () => {
      renderComponent();

      // Enter editing mode
      const displayContainer = screen.getByText('Test value').parentElement;
      await fireEvent.click(displayContainer);

      // Change text and save
      const input = screen.getByRole('textbox');
      await fireEvent.update(input, 'Changed value');

      const saveButton = screen.getByText('Save');
      await fireEvent.click(saveButton);

      // Should emit onSave with new value
      expect(onSave).toHaveBeenCalledWith('Changed value');
      expect(onSave).toHaveBeenCalledTimes(1);
    });

    it('does not emit onSave when canceling', async () => {
      renderComponent();

      // Enter editing mode and change text
      const displayContainer = screen.getByText('Test value').parentElement;
      await fireEvent.click(displayContainer);

      const input = screen.getByRole('textbox');
      await fireEvent.update(input, 'Changed value');

      // Cancel editing
      const cancelButton = screen.getByText('Cancel');
      await fireEvent.click(cancelButton);

      // Should not emit onSave
      expect(onSave).not.toHaveBeenCalled();
    });
  });

  describe('Props and Defaults', () => {
    it('uses default values when props are not provided', () => {
      render(BrandbotTextEditable, {
        stubs: ['xpl-icon'],
      });

      expect(screen.getByText('Click to edit')).toBeInTheDocument();
    });

    it('applies custom minLength and maxLength', async () => {
      renderComponent({
        minLength: 2,
        maxLength: 4,
        modelValue: 'Hi',
      });

      // Enter editing mode
      const displayContainer = screen.getByText('Hi').parentElement;
      await fireEvent.click(displayContainer);

      const input = screen.getByRole('textbox');

      // Test minimum length
      await fireEvent.update(input, 'H');
      expect(saveHostDisabled()).toBe('true');

      await fireEvent.update(input, 'Hi');
      expect(saveHostDisabled()).toBeFalsy();

      // Test maximum length (exclusive)
      await fireEvent.update(input, 'Test');
      expect(saveHostDisabled()).toBe('true');

      await fireEvent.update(input, 'Hi!');
      expect(saveHostDisabled()).toBeFalsy();
    });
  });

  describe('Reactive Updates', () => {
    it('updates display when value prop changes', async () => {
      const { rerender } = renderComponent({ modelValue: 'Initial' });

      expect(screen.getByText('Initial')).toBeInTheDocument();

      // Update props
      await rerender({ modelValue: 'Updated' });

      expect(screen.getByText('Updated')).toBeInTheDocument();
      expect(screen.queryByText('Initial')).not.toBeInTheDocument();
    });

    it('updates input value when value prop changes during editing', async () => {
      const { rerender } = renderComponent({ modelValue: 'Initial' });

      // Enter editing mode
      const displayContainer = screen.getByText('Initial').parentElement;
      await fireEvent.click(displayContainer);

      const input = screen.getByRole('textbox');
      expect(input.value).toBe('Initial');

      // Update props while in editing mode
      await rerender({ modelValue: 'Updated' });

      expect(input.value).toBe('Updated');
    });

    it('handles null/undefined value prop changes', async () => {
      const { rerender } = renderComponent({ modelValue: 'Initial' });

      expect(screen.getByText('Initial')).toBeInTheDocument();

      // Update to null
      await rerender({ modelValue: null });

      expect(screen.getByText('Click to edit')).toBeInTheDocument();

      // Update to undefined
      await rerender({ modelValue: undefined });

      expect(screen.getByText('Click to edit')).toBeInTheDocument();
    });

    it('updates edit icon visibility when props change', async () => {
      const { rerender } = renderComponent({
        modelValue: 'Test',
        editIconAlwaysVisible: false,
      });

      let icon = screen.getByTestId('pencil-icon');
      expect(icon).toHaveClass('display-on-hover');

      // Change to always visible
      await rerender({
        modelValue: 'Test',
        editIconAlwaysVisible: true,
      });

      icon = screen.getByTestId('pencil-icon');
      expect(icon).not.toHaveClass('display-on-hover');
    });
  });

  describe('Edge Cases', () => {
    it('handles empty string value correctly', async () => {
      renderComponent({ modelValue: '' });

      // Should show placeholder
      expect(screen.getByText('Click to edit')).toBeInTheDocument();

      // Enter editing mode
      const displayContainer = screen.getByText('Click to edit').parentElement;
      await fireEvent.click(displayContainer);

      // Input should be empty
      const input = screen.getByRole('textbox');
      expect(input.value).toBe('');

      // Add valid text and save
      await fireEvent.update(input, 'New text');
      const saveButton = screen.getByText('Save');
      await fireEvent.click(saveButton);

      expect(onSave).toHaveBeenCalledWith('New text');
    });

    it('handles whitespace-only input', async () => {
      renderComponent({ minLength: 1, maxLength: 10 });

      // Enter editing mode
      const displayContainer = screen.getByText('Test value').parentElement;
      await fireEvent.click(displayContainer);

      // Set whitespace-only input
      const input = screen.getByRole('textbox');
      await fireEvent.update(input, '   ');

      await waitFor(() => {
        expect(saveHostDisabled()).toBeFalsy();
      });
    });

    it('handles rapid mode switching', async () => {
      renderComponent();

      const displayContainer = screen.getByText('Test value').parentElement;

      // Rapidly switch modes
      await fireEvent.click(displayContainer);
      expect(screen.getByRole('textbox')).toBeInTheDocument();

      const cancelButton = screen.getByText('Cancel');
      await fireEvent.click(cancelButton);
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();

      await fireEvent.click(displayContainer);
      expect(screen.getByRole('textbox')).toBeInTheDocument();

      const input = screen.getByRole('textbox');
      expect(input.value).toBe('Test value');
    });
  });
});
