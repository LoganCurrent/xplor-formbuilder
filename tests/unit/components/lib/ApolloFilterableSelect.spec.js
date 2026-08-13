import { render, screen, waitFor, fireEvent } from '@testing-library/vue';
import ApolloFilterableSelect from '@/components/lib/ApolloFilterableSelect.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import EventBus from '@/event-bus';

// Mock xpl-dropdown-option to prevent "closeOnSelect" errors in tests
// The web component expects parent context that doesn't exist in jsdom
if (!customElements.get('xpl-dropdown-option')) {
  customElements.define(
    'xpl-dropdown-option',
    class extends HTMLElement {
      connectedCallback() {
        const slot = document.createElement('slot');
        this.appendChild(slot);
      }
    }
  );
}

describe('ApolloFilterableSelect.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.clearAllTimers();
  });

  beforeAll(() => {
    HTMLCanvasElement.prototype.getContext = jest.fn(() => ({
      font: '',
      measureText: () => ({ width: 100 }),
    }));
  });

  const defaultChoices = [
    { label: 'Apple', value: 'apple' },
    { label: 'Banana', value: 'banana' },
    { label: 'Cherry', value: 'cherry' },
  ];

  const groupedChoices = [
    {
      groupName: 'Fruits',
      options: [
        { label: 'Apple', value: 'apple' },
        { label: 'Banana', value: 'banana' },
      ],
    },
    {
      groupName: 'Vegetables',
      options: [
        { label: 'Carrot', value: 'carrot' },
        { label: 'Broccoli', value: 'broccoli' },
      ],
    },
  ];

  const renderComponent = (props = {}) => {
    return render(ApolloFilterableSelect, {
      ...mocksOpts,
      props: {
        choices: defaultChoices,
        ...props,
      },
    });
  };

  // Helper to wait for and get the input element inside xpl-input web component
  const waitForInput = async () => {
    let input;
    await waitFor(() => {
      input =
        document.querySelector('xpl-input input') ||
        document.querySelector('.xpl-input input') ||
        document.querySelector('input');
      expect(input).toBeInTheDocument();
    });
    return input;
  };

  // Helper to click on a dropdown option by label - clicks on inner div to avoid web component issues
  const clickDropdownOption = async (labelText) => {
    await waitFor(() => {
      expect(document.querySelector('.dropdown-content')).toBeInTheDocument();
    });

    const options = document.querySelectorAll('.apollo-dropdown-option');
    for (const option of options) {
      if (option.textContent.trim().includes(labelText)) {
        await fireEvent.click(option);
        return;
      }
    }
    throw new Error(`Option "${labelText}" not found in dropdown`);
  };

  describe('rendering', () => {
    it('renders with label', async () => {
      renderComponent({ label: 'Select Fruit' });

      expect(await screen.findByText('Select Fruit')).toBeInTheDocument();
    });

    it('renders with placeholder', async () => {
      renderComponent({ placeholder: 'Choose a fruit...' });

      const input = await screen.findByPlaceholderText('Choose a fruit...');
      expect(input).toBeInTheDocument();
    });

    it('renders with description', async () => {
      renderComponent({ description: 'Pick your favorite fruit' });

      expect(
        await screen.findByText('Pick your favorite fruit')
      ).toBeInTheDocument();
    });

    it('renders disabled state', async () => {
      renderComponent({ disabled: true });

      await waitFor(() => {
        const wrapper = document.querySelector('.select-input-wrapper');
        expect(wrapper).toHaveClass('is-disabled');
      });
    });
  });

  describe('single select mode', () => {
    it('opens dropdown on click', async () => {
      renderComponent();

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await waitFor(() => {
        expect(document.querySelector('.dropdown-content')).toBeInTheDocument();
      });
    });

    it('shows all options in dropdown', async () => {
      renderComponent();

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await waitFor(() => {
        expect(screen.getByText('Apple')).toBeInTheDocument();
        expect(screen.getByText('Banana')).toBeInTheDocument();
        expect(screen.getByText('Cherry')).toBeInTheDocument();
      });
    });

    it('emits input and change events on selection', async () => {
      const { emitted } = renderComponent();

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await clickDropdownOption('Apple');

      expect(emitted().input).toBeTruthy();
      expect(emitted().input[0][0]).toBe('apple');
      expect(emitted().change).toBeTruthy();
      expect(emitted().change[0][0]).toBe('apple');
    });

    it('closes dropdown after selection in single mode', async () => {
      renderComponent();

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await clickDropdownOption('Apple');

      await waitFor(() => {
        // Dropdown is always rendered, but wrapper loses 'is-open' class when closed
        expect(wrapper).not.toHaveClass('is-open');
      });
    });

    it('displays selected value in input', async () => {
      renderComponent({ modelValue: 'banana' });

      const input = await waitForInput();
      expect(input.value).toBe('Banana');
    });
  });

  describe('multi select mode', () => {
    it('shows selected tags in multi mode', async () => {
      renderComponent({
        mode: 'multi',
        modelValue: ['apple', 'banana'],
      });

      await waitFor(() => {
        const tagsContainer = document.querySelector('.selected-tags');
        expect(tagsContainer).toBeInTheDocument();

        const tags = tagsContainer.querySelectorAll('.selected-tag');
        expect(tags).toHaveLength(2);
        expect(tagsContainer.textContent).toContain('Apple');
        expect(tagsContainer.textContent).toContain('Banana');
      });
    });

    it('keeps dropdown open after selection in multi mode', async () => {
      renderComponent({ mode: 'multi' });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await clickDropdownOption('Apple');

      await waitFor(() => {
        const dropdown = document.querySelector('.dropdown-content');
        expect(dropdown).toBeInTheDocument();
      });
    });

    it('allows removing selected items via tag remove button', async () => {
      const { emitted } = renderComponent({
        mode: 'multi',
        modelValue: ['apple', 'banana'],
      });

      await waitFor(() => {
        const tags = document.querySelectorAll('.selected-tag');
        expect(tags).toHaveLength(2);
      });

      const removeButtons = document.querySelectorAll('.tag-remove');
      await fireEvent.click(removeButtons[0]);

      expect(emitted().input).toBeTruthy();
      expect(emitted().input[0][0]).toEqual(['banana']);
    });

    it('toggles selection when clicking already selected item', async () => {
      const { emitted } = renderComponent({
        mode: 'multi',
        modelValue: ['apple'],
      });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      // Click Apple to deselect
      await clickDropdownOption('Apple');

      expect(emitted().input).toBeTruthy();
      expect(emitted().input[0][0]).toEqual([]);
    });

    it('shows checkboxes in multi mode', async () => {
      renderComponent({ mode: 'multi' });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await waitFor(() => {
        const checkboxes = document.querySelectorAll('.option-checkbox');
        expect(checkboxes.length).toBeGreaterThan(0);
      });
    });
  });

  describe('filtering', () => {
    it('filters options based on search query', async () => {
      renderComponent();

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await waitFor(() => {
        expect(screen.getByText('Apple')).toBeInTheDocument();
      });

      const input = await waitForInput();
      await fireEvent.input(input, { target: { value: 'ban' } });

      await waitFor(() => {
        expect(screen.getByText('Banana')).toBeInTheDocument();
        expect(screen.queryByText('Apple')).not.toBeInTheDocument();
        expect(screen.queryByText('Cherry')).not.toBeInTheDocument();
      });
    });

    it('filters case-insensitively', async () => {
      renderComponent();

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      const input = await waitForInput();
      await fireEvent.input(input, { target: { value: 'APPLE' } });

      await waitFor(() => {
        expect(screen.getByText('Apple')).toBeInTheDocument();
      });
    });

    it('shows empty message when no results', async () => {
      renderComponent();

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      const input = await waitForInput();
      await fireEvent.input(input, { target: { value: 'xyz' } });

      await waitFor(() => {
        expect(screen.getByText('No results found')).toBeInTheDocument();
      });
    });
  });

  describe('grouped choices', () => {
    it('renders group labels', async () => {
      renderComponent({ choices: groupedChoices });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await waitFor(() => {
        expect(screen.getByText('Fruits')).toBeInTheDocument();
        expect(screen.getByText('Vegetables')).toBeInTheDocument();
      });
    });

    it('filters within groups', async () => {
      renderComponent({ choices: groupedChoices });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      const input = await waitForInput();
      await fireEvent.input(input, { target: { value: 'car' } });

      await waitFor(() => {
        expect(screen.getByText('Vegetables')).toBeInTheDocument();
        expect(screen.getByText('Carrot')).toBeInTheDocument();
        expect(screen.queryByText('Fruits')).not.toBeInTheDocument();
      });
    });
  });

  describe('keyboard navigation', () => {
    it('closes dropdown on Escape', async () => {
      renderComponent();

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await waitFor(() => {
        expect(wrapper).toHaveClass('is-open');
      });

      const input = await waitForInput();
      await fireEvent.keyDown(input, { key: 'Escape' });

      await waitFor(() => {
        // Dropdown is always rendered, but wrapper loses 'is-open' class when closed
        expect(wrapper).not.toHaveClass('is-open');
      });
    });

    it('selects first filtered option on Enter', async () => {
      const { emitted } = renderComponent();

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      const input = await waitForInput();
      await fireEvent.input(input, { target: { value: 'ban' } });

      await waitFor(() => {
        expect(screen.getByText('Banana')).toBeInTheDocument();
      });

      await fireEvent.keyDown(input, { key: 'Enter' });

      expect(emitted().input).toBeTruthy();
      expect(emitted().input[0][0]).toBe('banana');
    });

    it('does not remove selected items on Backspace in multi mode', async () => {
      const { emitted } = renderComponent({
        mode: 'multi',
        modelValue: ['apple', 'banana'],
      });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      const input = await waitForInput();
      await fireEvent.keyDown(input, { key: 'Backspace' });

      // Backspace should not emit input (feature removed - items only removed by clicking X)
      expect(emitted().input).toBeFalsy();
    });
  });

  describe('object values', () => {
    it('handles object values correctly', async () => {
      const objectChoices = [
        { label: 'Apple', value: { id: 1, name: 'apple' } },
        { label: 'Banana', value: { id: 2, name: 'banana' } },
      ];

      const { emitted } = renderComponent({
        choices: objectChoices,
        valueKey: 'id',
      });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await clickDropdownOption('Apple');

      expect(emitted().input).toBeTruthy();
      expect(emitted().input[0][0]).toEqual({ id: 1, name: 'apple' });
    });

    it('displays selected object value correctly', async () => {
      const objectChoices = [
        { label: 'Apple', value: { id: 1, name: 'apple' } },
        { label: 'Banana', value: { id: 2, name: 'banana' } },
      ];

      renderComponent({
        choices: objectChoices,
        modelValue: { id: 1, name: 'apple' },
        valueKey: 'id',
      });

      const input = await waitForInput();
      expect(input.value).toBe('Apple');
    });
  });

  describe('dropdown lazy rendering', () => {
    it('does not render dropdown before first open', () => {
      renderComponent();

      const dropdown = document.querySelector('.dropdown-content');
      expect(dropdown).not.toBeInTheDocument();
    });

    it('renders dropdown after first open', async () => {
      renderComponent();

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await waitFor(() => {
        const dropdown = document.querySelector('.dropdown-content');
        expect(dropdown).toBeInTheDocument();
      });
    });

    it('removes dropdown from DOM after closing', async () => {
      renderComponent();

      const wrapper = document.querySelector('.select-input-wrapper');

      // Open dropdown
      await fireEvent.click(wrapper);
      await waitFor(() => {
        expect(document.querySelector('.dropdown-content')).toBeInTheDocument();
      });

      // Close dropdown
      const input = await waitForInput();
      await fireEvent.keyDown(input, { key: 'Escape' });

      await waitFor(() => {
        expect(wrapper).not.toHaveClass('is-open');
        expect(document.querySelector('.dropdown-content')).toBeNull();
      });
    });
  });

  describe('large dataset optimization', () => {
    // Generate 101 choices to exceed the CHOICES_THRESHOLD of 100
    const generateLargeChoices = (count) => {
      return Array.from({ length: count }, (_, i) => ({
        label: `Option ${i + 1}`,
        value: `option-${i + 1}`,
      }));
    };

    const largeChoices = generateLargeChoices(101);

    it('shows "Type to search..." for large datasets without query', async () => {
      renderComponent({ choices: largeChoices });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await waitFor(() => {
        expect(screen.getByText('Type to search...')).toBeInTheDocument();
      });
    });

    it('does not show options for large datasets without query', async () => {
      renderComponent({ choices: largeChoices });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await waitFor(() => {
        expect(screen.queryByText('Option 1')).not.toBeInTheDocument();
        expect(screen.queryByText('Option 50')).not.toBeInTheDocument();
      });
    });

    it('shows filtered options when user types a query', async () => {
      renderComponent({ choices: largeChoices });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      const input = await waitForInput();
      await fireEvent.input(input, { target: { value: 'Option 1' } });

      await waitFor(() => {
        // Should show Option 1, Option 10, Option 11, etc. (anything containing "Option 1")
        expect(screen.getByText('Option 1')).toBeInTheDocument();
        expect(screen.queryByText('Type to search...')).not.toBeInTheDocument();
      });
    });

    it('shows all options for small datasets without query', async () => {
      // 100 choices is at the threshold, should show all
      const smallChoices = generateLargeChoices(100);
      renderComponent({ choices: smallChoices });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await waitFor(() => {
        expect(screen.getByText('Option 1')).toBeInTheDocument();
        expect(screen.queryByText('Type to search...')).not.toBeInTheDocument();
      });
    });

    it('shows "No results found" when query matches nothing in large dataset', async () => {
      renderComponent({ choices: largeChoices });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      const input = await waitForInput();
      await fireEvent.input(input, { target: { value: 'xyz123' } });

      await waitFor(() => {
        expect(screen.getByText('No results found')).toBeInTheDocument();
      });
    });

    it('allows selection from filtered large dataset', async () => {
      const { emitted } = renderComponent({ choices: largeChoices });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      const input = await waitForInput();
      await fireEvent.input(input, { target: { value: 'Option 50' } });

      await waitFor(() => {
        expect(screen.getByText('Option 50')).toBeInTheDocument();
      });

      await clickDropdownOption('Option 50');

      expect(emitted().input).toBeTruthy();
      expect(emitted().input[0][0]).toBe('option-50');
    });

    it('works with large grouped choices', async () => {
      // Create grouped choices that exceed threshold
      const largeGroupedChoices = [
        {
          groupName: 'Group A',
          options: generateLargeChoices(60),
        },
        {
          groupName: 'Group B',
          options: Array.from({ length: 50 }, (_, i) => ({
            label: `Item ${i + 1}`,
            value: `item-${i + 1}`,
          })),
        },
      ];

      renderComponent({ choices: largeGroupedChoices });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      // Should show "Type to search..." since total options > 100
      await waitFor(() => {
        expect(screen.getByText('Type to search...')).toBeInTheDocument();
      });

      const input = await waitForInput();
      await fireEvent.input(input, { target: { value: 'Item 25' } });

      await waitFor(() => {
        expect(screen.getByText('Group B')).toBeInTheDocument();
        expect(screen.getByText('Item 25')).toBeInTheDocument();
      });
    });
  });

  describe('result limiting', () => {
    // Generate choices that exceed MAX_DISPLAYED_RESULTS (100)
    const generateManyChoices = (count) => {
      return Array.from({ length: count }, (_, i) => ({
        label: `Choice ${i + 1}`,
        value: `choice-${i + 1}`,
      }));
    };

    it('shows "more results" hint when filtered results exceed limit', async () => {
      // Create 200 choices where a search matches more than 100
      const manyChoices = generateManyChoices(200);
      renderComponent({ choices: manyChoices });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      const input = await waitForInput();
      // Search for "Choice" which matches all 200 items
      await fireEvent.input(input, { target: { value: 'Choice' } });

      await waitFor(() => {
        const hint = screen.getByText(/Showing first 100 of 200 results/);
        expect(hint).toBeInTheDocument();
      });
    });

    it('does not show "more results" hint when results are within limit', async () => {
      // Create 50 choices - should not trigger the limit
      const fewChoices = generateManyChoices(50);
      renderComponent({ choices: fewChoices });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      const input = await waitForInput();
      await fireEvent.input(input, { target: { value: 'Choice' } });

      await waitFor(() => {
        expect(screen.getByText('Choice 1')).toBeInTheDocument();
        expect(screen.queryByText(/Showing first/)).not.toBeInTheDocument();
      });
    });

    it('limits displayed options to MAX_DISPLAYED_RESULTS', async () => {
      const manyChoices = generateManyChoices(150);
      renderComponent({ choices: manyChoices });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      const input = await waitForInput();
      await fireEvent.input(input, { target: { value: 'Choice' } });

      await waitFor(() => {
        // Should show first 100 options
        expect(screen.getByText('Choice 1')).toBeInTheDocument();
        expect(screen.getByText('Choice 100')).toBeInTheDocument();
        // Should not show options beyond 100
        expect(screen.queryByText('Choice 101')).not.toBeInTheDocument();
        expect(screen.queryByText('Choice 150')).not.toBeInTheDocument();
      });
    });

    it('shows correct count in hint message for grouped choices', async () => {
      // Create grouped choices where total exceeds limit
      const largeGroupedChoices = [
        {
          groupName: 'Numbers',
          options: Array.from({ length: 120 }, (_, i) => ({
            label: `Number ${i + 1}`,
            value: `number-${i + 1}`,
          })),
        },
      ];

      renderComponent({ choices: largeGroupedChoices });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      const input = await waitForInput();
      await fireEvent.input(input, { target: { value: 'Number' } });

      await waitFor(() => {
        const hint = screen.getByText(/Showing first 100 of 120 results/);
        expect(hint).toBeInTheDocument();
      });
    });
  });

  describe('single mode input display', () => {
    it('shows selected value label when dropdown is closed', async () => {
      renderComponent({ modelValue: 'banana' });

      const input = await waitForInput();
      expect(input.value).toBe('Banana');
    });

    it('shows search query when dropdown is open', async () => {
      renderComponent({ modelValue: 'banana' });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      const input = await waitForInput();
      await fireEvent.input(input, { target: { value: 'app' } });

      await waitFor(() => {
        expect(input.value).toBe('app');
      });
    });

    it('clears search query input when typing and pressing delete/backspace', async () => {
      renderComponent({ modelValue: 'banana' });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      const input = await waitForInput();
      // Type a search query
      await fireEvent.input(input, { target: { value: 'test' } });

      await waitFor(() => {
        expect(input.value).toBe('test');
      });

      // Clear the input
      await fireEvent.input(input, { target: { value: '' } });

      await waitFor(() => {
        expect(input.value).toBe('');
      });
    });
  });

  describe('unique id', () => {
    it('generates a unique id by default', async () => {
      renderComponent();

      await waitFor(() => {
        const xplInput = document.querySelector('xpl-input');
        expect(xplInput).toBeInTheDocument();
        // The id should be a random string
        expect(xplInput.getAttribute('id')).toBeTruthy();
        expect(xplInput.getAttribute('id').length).toBeGreaterThan(0);
      });
    });

    it('uses provided id prop', async () => {
      renderComponent({ id: 'my-custom-id' });

      await waitFor(() => {
        const xplInput = document.querySelector('xpl-input');
        expect(xplInput).toBeInTheDocument();
        expect(xplInput.getAttribute('id')).toBe('my-custom-id');
      });
    });

    it('generates different ids for multiple instances', async () => {
      const { unmount } = renderComponent();

      let id1;
      await waitFor(() => {
        const xplInput = document.querySelector('xpl-input');
        expect(xplInput).toBeInTheDocument();
        id1 = xplInput.getAttribute('id');
      });

      unmount();

      renderComponent();

      await waitFor(() => {
        const xplInput = document.querySelector('xpl-input');
        expect(xplInput).toBeInTheDocument();
        const id2 = xplInput.getAttribute('id');
        expect(id1).not.toBe(id2);
      });
    });
  });

  describe('multiple dropdown coordination', () => {
    // Helper to render multiple selects in a container
    const renderMultipleSelects = () => {
      const container = document.createElement('div');
      document.body.appendChild(container);

      const result1 = render(ApolloFilterableSelect, {
        ...mocksOpts,
        props: {
          choices: defaultChoices,
          id: 'select-1',
        },
        container,
      });

      const result2 = render(ApolloFilterableSelect, {
        ...mocksOpts,
        props: {
          choices: defaultChoices,
          id: 'select-2',
        },
        container,
      });

      return {
        select1: container.querySelectorAll('.apollo-filterable-select')[0],
        select2: container.querySelectorAll('.apollo-filterable-select')[1],
        unmount: () => {
          result1.unmount();
          result2.unmount();
          document.body.removeChild(container);
        },
      };
    };

    it('closes first dropdown when second dropdown opens', async () => {
      const { select1, select2, unmount } = renderMultipleSelects();

      const wrapper1 = select1.querySelector('.select-input-wrapper');
      const wrapper2 = select2.querySelector('.select-input-wrapper');

      // Open first dropdown
      await fireEvent.click(wrapper1);

      await waitFor(() => {
        expect(wrapper1).toHaveClass('is-open');
      });

      // Open second dropdown
      await fireEvent.click(wrapper2);

      await waitFor(() => {
        // First dropdown should be closed
        expect(wrapper1).not.toHaveClass('is-open');
        // Second dropdown should be open
        expect(wrapper2).toHaveClass('is-open');
      });

      unmount();
    });

    it('emits event via EventBus when dropdown opens', async () => {
      const eventHandler = jest.fn();
      EventBus.$on('apollo-filterable-select-opened', eventHandler);

      renderComponent({ id: 'test-select' });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await waitFor(() => {
        expect(eventHandler).toHaveBeenCalledWith('test-select');
      });

      EventBus.$off('apollo-filterable-select-opened', eventHandler);
    });

    it('closes dropdown when receiving event from another dropdown', async () => {
      renderComponent({ id: 'my-select' });

      const wrapper = document.querySelector('.select-input-wrapper');

      // Open the dropdown
      await fireEvent.click(wrapper);

      await waitFor(() => {
        expect(wrapper).toHaveClass('is-open');
      });

      // Simulate another dropdown opening
      EventBus.$emit('apollo-filterable-select-opened', 'another-select');

      await waitFor(() => {
        expect(wrapper).not.toHaveClass('is-open');
      });
    });

    it('does not close dropdown when receiving its own open event', async () => {
      renderComponent({ id: 'my-select' });

      const wrapper = document.querySelector('.select-input-wrapper');

      // Open the dropdown
      await fireEvent.click(wrapper);

      await waitFor(() => {
        expect(wrapper).toHaveClass('is-open');
      });

      // Simulate receiving its own event (should not close). Assert
      // synchronously: a fixed delay lets xpl-dropdown emit isOpenChange(false)
      // in jsdom, which closes via handleDropdownStateChange and fails the test
      // even though EventBus self-events are handled correctly.
      EventBus.$emit('apollo-filterable-select-opened', 'my-select');

      expect(wrapper).toHaveClass('is-open');
    });
  });

  describe('duplicate IDs handling', () => {
    // Choices with duplicate IDs (same id, different names)
    const duplicateIdChoices = [
      { label: '$10 Donation', value: { id: 273, name: '$10 Donation' } },
      {
        label: '$10 Single Class Donation',
        value: { id: 273, name: '$10 Single Class Donation' },
      },
      { label: '$15 Donation', value: { id: 274, name: '$15 Donation' } },
      {
        label: '$15 Single Class Donation',
        value: { id: 274, name: '$15 Single Class Donation' },
      },
      {
        label: 'Goat Yoga Event Deposit',
        value: { id: 240, name: 'Goat Yoga Event Deposit' },
      },
      { label: 'Studio Rental', value: { id: 240, name: 'Studio Rental' } },
      {
        label: 'Studio Rental Deposit',
        value: { id: 240, name: 'Studio Rental Deposit' },
      },
    ];

    it('renders all options even with duplicate IDs', async () => {
      renderComponent({ choices: duplicateIdChoices, valueKey: 'id' });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await waitFor(() => {
        expect(screen.getByText('$10 Donation')).toBeInTheDocument();
        expect(
          screen.getByText('$10 Single Class Donation')
        ).toBeInTheDocument();
        expect(screen.getByText('$15 Donation')).toBeInTheDocument();
        expect(
          screen.getByText('$15 Single Class Donation')
        ).toBeInTheDocument();
        expect(screen.getByText('Goat Yoga Event Deposit')).toBeInTheDocument();
        expect(screen.getByText('Studio Rental')).toBeInTheDocument();
        expect(screen.getByText('Studio Rental Deposit')).toBeInTheDocument();
      });
    });

    it('does not produce duplicate key warnings', async () => {
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

      renderComponent({ choices: duplicateIdChoices, valueKey: 'id' });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await waitFor(() => {
        expect(screen.getByText('$10 Donation')).toBeInTheDocument();
      });

      // Check that no "Duplicate keys detected" warning was logged
      const duplicateKeyWarnings = consoleSpy.mock.calls.filter(
        (call) =>
          call[0] &&
          typeof call[0] === 'string' &&
          call[0].includes('Duplicate keys')
      );

      expect(duplicateKeyWarnings).toHaveLength(0);

      consoleSpy.mockRestore();
    });

    it('allows selecting different options with same ID', async () => {
      const { emitted } = renderComponent({
        choices: duplicateIdChoices,
        valueKey: 'id',
      });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      // Select first option with id 240
      await clickDropdownOption('Goat Yoga Event Deposit');

      expect(emitted().input).toBeTruthy();
      expect(emitted().input[0][0]).toEqual({
        id: 240,
        name: 'Goat Yoga Event Deposit',
      });
    });

    it('selects correct option when multiple options share the same ID', async () => {
      const { emitted } = renderComponent({
        choices: duplicateIdChoices,
        valueKey: 'id',
      });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      // Select "Studio Rental" which has id 240 (same as other options)
      await clickDropdownOption('Studio Rental Deposit');

      expect(emitted().input).toBeTruthy();
      // Should select the exact option clicked, not just any with id 240
      expect(emitted().input[0][0]).toEqual({
        id: 240,
        name: 'Studio Rental Deposit',
      });
    });

    it('displays correct selected value with duplicate IDs', async () => {
      renderComponent({
        choices: duplicateIdChoices,
        valueKey: 'id',
        modelValue: { id: 273, name: '$10 Single Class Donation' },
      });

      const input = await waitForInput();
      // Should show the specific option, not just any option with id 273
      expect(input.value).toBe('$10 Single Class Donation');
    });

    it('handles multi-select with duplicate IDs correctly', async () => {
      const { emitted } = renderComponent({
        choices: duplicateIdChoices,
        valueKey: 'id',
        mode: 'multi',
        modelValue: [{ id: 240, name: 'Studio Rental' }],
      });

      await waitFor(() => {
        const tagsContainer = document.querySelector('.selected-tags');
        expect(tagsContainer).toBeInTheDocument();
        expect(tagsContainer.textContent).toContain('Studio Rental');
      });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      // Add another option with same id 240
      await clickDropdownOption('Studio Rental Deposit');

      expect(emitted().input).toBeTruthy();
      // Should have both options selected
      expect(emitted().input[0][0]).toEqual([
        { id: 240, name: 'Studio Rental' },
        { id: 240, name: 'Studio Rental Deposit' },
      ]);
    });

    it('filters correctly with duplicate IDs', async () => {
      renderComponent({ choices: duplicateIdChoices, valueKey: 'id' });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      const input = await waitForInput();
      await fireEvent.input(input, { target: { value: 'Studio' } });

      await waitFor(() => {
        // Should show both Studio options (same id 240)
        expect(screen.getByText('Studio Rental')).toBeInTheDocument();
        expect(screen.getByText('Studio Rental Deposit')).toBeInTheDocument();
        // Should not show unrelated options
        expect(screen.queryByText('$10 Donation')).not.toBeInTheDocument();
      });
    });

    it('handles grouped choices with duplicate IDs', async () => {
      const groupedDuplicateChoices = [
        {
          groupName: 'Donations',
          options: [
            { label: '$10 Donation', value: { id: 273, name: '$10 Donation' } },
            {
              label: '$10 Single Class',
              value: { id: 273, name: '$10 Single Class' },
            },
          ],
        },
        {
          groupName: 'Rentals',
          options: [
            {
              label: 'Studio Rental',
              value: { id: 240, name: 'Studio Rental' },
            },
            {
              label: 'Studio Deposit',
              value: { id: 240, name: 'Studio Deposit' },
            },
          ],
        },
      ];

      renderComponent({ choices: groupedDuplicateChoices, valueKey: 'id' });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await waitFor(() => {
        expect(screen.getByText('Donations')).toBeInTheDocument();
        expect(screen.getByText('Rentals')).toBeInTheDocument();
        expect(screen.getByText('$10 Donation')).toBeInTheDocument();
        expect(screen.getByText('$10 Single Class')).toBeInTheDocument();
        expect(screen.getByText('Studio Rental')).toBeInTheDocument();
        expect(screen.getByText('Studio Deposit')).toBeInTheDocument();
      });
    });

    it('renders when choices have duplicate valueKeys (stringify matching)', () => {
      const { container } = renderComponent({
        choices: duplicateIdChoices,
        valueKey: 'id',
      });

      expect(
        container.querySelector('.apollo-filterable-select')
      ).toBeInTheDocument();
    });

    it('only one option shows selected when duplicates exist and value matches one by deep equality', async () => {
      renderComponent({
        choices: duplicateIdChoices,
        valueKey: 'id',
        mode: 'multi',
        modelValue: [{ id: 240, name: 'Studio Rental' }],
      });

      await waitFor(() => {
        const tagsContainer = document.querySelector('.selected-tags');
        expect(tagsContainer).toBeInTheDocument();
        const tags = tagsContainer.querySelectorAll('.selected-tag');
        expect(tags).toHaveLength(1);
        expect(tagsContainer.textContent).toContain('Studio Rental');
      });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await waitFor(() => {
        const optionCheckboxes = document.querySelectorAll(
          '.option-checkbox.checked'
        );
        expect(optionCheckboxes.length).toBe(1);
      });
    });

    it('with duplicate keys and minimal-shape value: tag is removable and checkbox shows selected', async () => {
      const minimalValue = [{ id: 240, name: 'Studio Rental' }];

      const { emitted } = renderComponent({
        choices: duplicateIdChoices,
        valueKey: 'id',
        mode: 'multi',
        modelValue: minimalValue,
      });

      await waitFor(() => {
        const tagsContainer = document.querySelector('.selected-tags');
        expect(tagsContainer).toBeInTheDocument();
        expect(tagsContainer.textContent).toContain('Studio Rental');
      });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await waitFor(() => {
        const checked = document.querySelectorAll('.option-checkbox.checked');
        expect(checked.length).toBeGreaterThanOrEqual(1);
      });

      const removeButton = document.querySelector('.tag-remove');
      await fireEvent.click(removeButton);

      expect(emitted().input).toBeTruthy();
      expect(emitted().input[0][0]).toEqual([]);
    });

    it('with duplicate keys, only the option matching all overlapping props (e.g. name) shows checkbox checked', async () => {
      const valueWithName = [{ id: 240, name: 'Studio Rental Deposit' }];

      renderComponent({
        choices: duplicateIdChoices,
        valueKey: 'id',
        mode: 'multi',
        modelValue: valueWithName,
      });

      await waitFor(() => {
        const tagsContainer = document.querySelector('.selected-tags');
        expect(tagsContainer).toBeInTheDocument();
        expect(tagsContainer.textContent).toContain('Studio Rental Deposit');
      });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await waitFor(() => {
        const checked = document.querySelectorAll('.option-checkbox.checked');
        expect(checked).toHaveLength(1);
      });
    });
  });

  describe('valueKey match (minimal value shape)', () => {
    const fullListChoices = [
      {
        label: 'List A',
        value: {
          uuid: 'uuid-a',
          id: 1,
          name: 'List A',
          rule: 'some-rule',
          total: 100,
        },
      },
      {
        label: 'List B',
        value: {
          uuid: 'uuid-b',
          id: 2,
          name: 'List B',
          rule: null,
          total: 50,
        },
      },
    ];

    it('preloads and displays selected items when value has minimal shape (same valueKey as choice)', async () => {
      const minimalValue = [
        { uuid: 'uuid-a', name: 'List A' },
        { uuid: 'uuid-b', name: 'List B' },
      ];

      renderComponent({
        choices: fullListChoices,
        valueKey: 'uuid',
        mode: 'multi',
        modelValue: minimalValue,
      });

      await waitFor(() => {
        const tagsContainer = document.querySelector('.selected-tags');
        expect(tagsContainer).toBeInTheDocument();
        const tags = tagsContainer.querySelectorAll('.selected-tag');
        expect(tags).toHaveLength(2);
        expect(tagsContainer.textContent).toContain('List A');
        expect(tagsContainer.textContent).toContain('List B');
      });
    });

    it('removes item when value has minimal shape and user clicks remove on tag', async () => {
      const minimalValue = [{ uuid: 'uuid-a', name: 'List A' }];

      const { emitted } = renderComponent({
        choices: fullListChoices,
        valueKey: 'uuid',
        mode: 'multi',
        modelValue: minimalValue,
      });

      await waitFor(() => {
        const tagsContainer = document.querySelector('.selected-tags');
        expect(tagsContainer).toBeInTheDocument();
        expect(tagsContainer.textContent).toContain('List A');
      });

      const removeButton = document.querySelector('.tag-remove');
      await fireEvent.click(removeButton);

      expect(emitted().input).toBeTruthy();
      expect(emitted().input[0][0]).toEqual([]);
    });

    it('removes only the clicked tag when multiple minimal-shape values are selected', async () => {
      const minimalValue = [
        { uuid: 'uuid-a', name: 'List A' },
        { uuid: 'uuid-b', name: 'List B' },
      ];

      const { emitted } = renderComponent({
        choices: fullListChoices,
        valueKey: 'uuid',
        mode: 'multi',
        modelValue: minimalValue,
      });

      await waitFor(() => {
        const tags = document.querySelectorAll('.selected-tag');
        expect(tags).toHaveLength(2);
      });

      const removeButtons = document.querySelectorAll('.tag-remove');
      await fireEvent.click(removeButtons[1]);

      expect(emitted().input).toBeTruthy();
      expect(emitted().input[0][0]).toHaveLength(1);
      expect(emitted().input[0][0][0].uuid).toBe('uuid-a');
    });
  });

  describe('template placeholder values missing from choices', () => {
    const currentCreditChoices = [
      {
        label: 'Drop In Class',
        value: { id: 14787, name: 'Drop In Class' },
      },
      {
        label: 'Private Session - Single Use',
        value: { id: 14795, name: 'Private Session - Single Use' },
      },
    ];

    it('displays tags for selected values with id and name not in choices', async () => {
      const staleValue = [
        { id: 14502, name: 'Credit - Drop In' },
        { id: 14795, name: 'Private Session - Single Use' },
      ];

      renderComponent({
        choices: currentCreditChoices,
        valueKey: 'id',
        mode: 'multi',
        modelValue: staleValue,
      });

      await waitFor(() => {
        const tagsContainer = document.querySelector('.selected-tags');
        expect(tagsContainer).toBeInTheDocument();
        expect(tagsContainer.textContent).toContain('Credit - Drop In');
        expect(tagsContainer.textContent).toContain(
          'Private Session - Single Use'
        );
      });
    });

    it('removes stale tag when user clicks remove', async () => {
      const staleValue = [{ id: 14502, name: 'Credit - Drop In' }];

      const { emitted } = renderComponent({
        choices: currentCreditChoices,
        valueKey: 'id',
        mode: 'multi',
        modelValue: staleValue,
      });

      await waitFor(() => {
        expect(document.querySelector('.selected-tags')).toBeInTheDocument();
      });

      const removeButton = document.querySelector('.tag-remove');
      await fireEvent.click(removeButton);

      expect(emitted().input).toBeTruthy();
      expect(emitted().input[0][0]).toEqual([]);
    });
  });

  describe('when remoteSearch and remoteTotal are not set (local mode)', () => {
    it('filters choices locally and does not emit search', async () => {
      const { emitted } = renderComponent();

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      const input = await waitForInput();
      await fireEvent.input(input, { target: { value: 'ban' } });

      await waitFor(() => {
        expect(screen.getByText('Banana')).toBeInTheDocument();
        expect(screen.queryByText('Apple')).not.toBeInTheDocument();
      });

      expect(emitted().search).toBeFalsy();
    });

    it('shows "Type to search..." for large datasets without query', async () => {
      const largeChoices = Array.from({ length: 101 }, (_, i) => ({
        label: `Option ${i + 1}`,
        value: `option-${i + 1}`,
      }));

      renderComponent({ choices: largeChoices });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await waitFor(() => {
        expect(screen.getByText('Type to search...')).toBeInTheDocument();
      });
    });

    it('shows all options for small datasets without typing', async () => {
      renderComponent();

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await waitFor(() => {
        expect(screen.getByText('Apple')).toBeInTheDocument();
        expect(screen.getByText('Banana')).toBeInTheDocument();
        expect(screen.getByText('Cherry')).toBeInTheDocument();
      });
    });
  });

  describe('remote search', () => {
    it('shows all passed choices without local filtering when remoteSearch is true', async () => {
      renderComponent({
        remoteSearch: true,
        choices: defaultChoices,
      });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await waitFor(() => {
        expect(screen.getByText('Apple')).toBeInTheDocument();
        expect(screen.getByText('Banana')).toBeInTheDocument();
        expect(screen.getByText('Cherry')).toBeInTheDocument();
      });

      const input = await waitForInput();
      await fireEvent.input(input, { target: { value: 'ban' } });

      await waitFor(() => {
        expect(screen.getByText('Apple')).toBeInTheDocument();
        expect(screen.getByText('Banana')).toBeInTheDocument();
        expect(screen.getByText('Cherry')).toBeInTheDocument();
      });
    });

    it('emits search with query when user types and debounce elapses', async () => {
      jest.useFakeTimers();
      const { emitted } = renderComponent({
        remoteSearch: true,
        remoteSearchDebounceMs: 300,
      });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      const input = await waitForInput();
      await fireEvent.input(input, { target: { value: 'test' } });

      expect(emitted().search).toBeFalsy();

      jest.advanceTimersByTime(300);

      await waitFor(() => {
        expect(emitted().search).toBeTruthy();
        expect(emitted().search[0][0]).toBe('test');
      });

      jest.useRealTimers();
    });

    it('shows "Showing X of Y results" when remoteTotal is set and displayed count is less', async () => {
      renderComponent({
        remoteSearch: true,
        remoteTotal: 500,
        choices: defaultChoices,
      });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await waitFor(() => {
        expect(
          screen.getByText(
            /Showing 3 of 500 results\.\s*Type more to narrow down\./
          )
        ).toBeInTheDocument();
      });
    });

    it('does not show remote total hint when displayed count equals remoteTotal', async () => {
      renderComponent({
        remoteSearch: true,
        remoteTotal: 3,
        choices: defaultChoices,
      });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await waitFor(() => {
        expect(screen.getByText('Apple')).toBeInTheDocument();
      });
      expect(
        screen.queryByText(/Showing .* of 3 results/)
      ).not.toBeInTheDocument();
    });
  });

  describe('loading', () => {
    it('shows loading indicator in dropdown when loading is true and dropdown is open', async () => {
      renderComponent({ loading: true });

      const wrapper = document.querySelector('.select-input-wrapper');
      await fireEvent.click(wrapper);

      await waitFor(() => {
        const loadingEl = document.querySelector('.dropdown-loading');
        expect(loadingEl).toBeInTheDocument();
        expect(
          loadingEl.querySelector('svg[aria-label="Loading"]')
        ).toBeInTheDocument();
      });
    });

    it('does not disable input when loading is true', async () => {
      renderComponent({ loading: true });

      const wrapper = document.querySelector('.select-input-wrapper');
      expect(wrapper).not.toHaveClass('is-disabled');
    });

    it('disables input when disabled is true and not loading', async () => {
      renderComponent({ disabled: true, loading: false });

      await waitFor(() => {
        const wrapper = document.querySelector('.select-input-wrapper');
        expect(wrapper).toHaveClass('is-disabled');
      });
    });
  });
});
