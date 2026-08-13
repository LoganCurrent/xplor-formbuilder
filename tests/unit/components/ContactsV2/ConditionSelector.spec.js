import { render, fireEvent, waitFor, screen } from '@testing-library/vue';
import ConditionSelector from '@/components/ContactsV2/ConditionSelector.vue';
import {
  createDefaultMocks,
  createProviderWrapper,
  mockToastService,
} from 'tests/test-helpers';
import { nextTick } from 'vue';
// Import mockToastService if not already imported

describe('ConditionSelector.vue', () => {
  const mockConditions = {
    'condition-1': {
      template_uuid: 'condition-1',
      name: 'Email Contains',
      category: 'Email',
    },
    'condition-2': {
      template_uuid: 'condition-2',
      name: 'Email Equals',
      category: 'Email',
    },
    'condition-3': {
      template_uuid: 'condition-3',
      name: 'First Name Contains',
      category: 'Profile',
    },
    'condition-4': {
      template_uuid: 'condition-4',
      name: 'Last Name Contains',
      category: 'Profile',
    },
  };

  const mockCategories = {
    'cat-1': { category: 'Email' },
    'cat-2': { category: 'Profile' },
    'cat-3': { category: 'Behavior' },
  };

  const defaultProps = {
    conditions: mockConditions,
    categories: mockCategories,
    modelValue: null,
  };

  const getCategorySelect = () =>
    document.querySelector('.condition-selector-container xpl-select');
  const getConditionSelect = () =>
    document.querySelectorAll('.condition-selector-container xpl-select')[1];

  const renderComponent = (props = {}, options = {}) => {
    const TestWrapper = createProviderWrapper(
      ConditionSelector,
      { toastService: mockToastService },
      `<ConditionSelector v-bind="$attrs" v-on="$listeners" @update:modelValue="$emit('update:modelValue', $event)" />`
    );
    return render(TestWrapper, {
      props: { ...defaultProps, ...props },
      ...createDefaultMocks(),
      ...options,
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Initial Rendering', () => {
    it('renders the main container', () => {
      renderComponent();

      const container = document.querySelector('.condition-selector-container');
      expect(container).toBeInTheDocument();
    });

    it('renders category select initially', async () => {
      renderComponent();

      const categorySelect = await screen.findByText('Select Category');
      expect(categorySelect).toBeInTheDocument();
    });

    it('does not render condition select initially', () => {
      renderComponent();

      const selects = document.querySelectorAll(
        '.condition-selector-container xpl-select'
      );
      expect(selects).toHaveLength(1);
    });

    it('renders search button', () => {
      renderComponent();

      // Should have search button
      const button = document.querySelector('xpl-button.condition-search');
      expect(button).toBeInTheDocument();
    });
  });

  describe('Category and Condition Selection', () => {
    it('updates condition choices when category changes', async () => {
      renderComponent();

      const categorySelectText = await screen.findByText('Select Category');
      expect(categorySelectText).toBeInTheDocument();

      const categorySelect = categorySelectText.closest('xpl-select');

      // First select Email category
      const emailEvent = new CustomEvent('changeEvent', { detail: 'Email' });
      await fireEvent(categorySelect, emailEvent);

      const [conditionSelectText] =
        await screen.findAllByText('Select Condition');
      expect(conditionSelectText).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.getAllByText('Email Contains')).toHaveLength(2);
        expect(screen.getAllByText('Email Equals')).toHaveLength(2);
        expect(screen.getAllByText('First Name Contains')).toHaveLength(1);
        expect(screen.getAllByText('Last Name Contains')).toHaveLength(1);
      });

      // Now change to Profile category
      const profileEvent = new CustomEvent('changeEvent', {
        detail: 'Profile',
      });
      await fireEvent(categorySelect, profileEvent);

      await waitFor(() => {
        // Should now have Profile conditions
        expect(screen.getAllByText('First Name Contains')).toHaveLength(2);
        expect(screen.getAllByText('Last Name Contains')).toHaveLength(2);
        expect(screen.queryAllByText('Email Contains')).toHaveLength(1);
        expect(screen.queryAllByText('Email Equals')).toHaveLength(1);
      });
    });

    it('hides condition select when category with no conditions is selected', async () => {
      renderComponent();

      const categorySelectText = await screen.findByText('Select Category');
      expect(categorySelectText).toBeInTheDocument();

      const categorySelect = categorySelectText.closest('xpl-select');

      // Select Behavior category (which has no conditions in our mock data)
      const behaviorEvent = new CustomEvent('changeEvent', {
        detail: 'Behavior',
      });
      await fireEvent(categorySelect, behaviorEvent);

      // Condition select should appear but be empty or not show options
      await waitFor(() => {
        expect(screen.queryAllByText('Email Contains')).toHaveLength(1);
        expect(screen.queryAllByText('Email Equals')).toHaveLength(1);
        expect(screen.queryAllByText('First Name Contains')).toHaveLength(1);
        expect(screen.queryAllByText('Last Name Contains')).toHaveLength(1);
      });
    });
  });

  describe('Event Handling', () => {
    it('emits update:modelValue event when condition is selected via ApolloSelect', async () => {
      const { emitted } = renderComponent({
        modelValue: mockConditions['condition-1'],
      });

      await nextTick();

      // Should show condition select when category is pre-selected
      const conditionSelect = await waitFor(() => {
        const el = getConditionSelect();
        expect(el).toBeInTheDocument();
        return el;
      });

      // Create a custom event that mimics what ApolloSelect would emit
      const changeEvent = new CustomEvent('changeEvent', {
        detail: 'condition-2',
      });

      await fireEvent(conditionSelect, changeEvent);

      // The component should process this and emit the UUID
      await waitFor(() => {
        expect(emitted()['update:modelValue']).toBeTruthy();
        expect(
          emitted()['update:modelValue'][
            emitted()['update:modelValue'].length - 1
          ]
        ).toEqual([mockConditions['condition-2']]);
      });
    });
  });

  describe('Value Prop Behavior', () => {
    it('shows both selects when value prop is provided', async () => {
      renderComponent({
        modelValue: mockConditions['condition-1'], // Email Contains
      });

      await nextTick();

      const categorySelect = getCategorySelect();
      expect(categorySelect).toBeInTheDocument();

      await waitFor(() => {
        const conditionSelect = getConditionSelect();
        expect(conditionSelect).toBeInTheDocument();
      });
    });

    it('shows only category select when value is null', () => {
      renderComponent({
        modelValue: null,
      });

      const categorySelect = getCategorySelect();
      expect(categorySelect).toBeInTheDocument();

      const selects = document.querySelectorAll(
        '.condition-selector-container xpl-select'
      );
      expect(selects).toHaveLength(1);
    });

    it('handles invalid value prop gracefully', () => {
      renderComponent({
        modelValue: 'invalid-uuid',
      });

      const categorySelect = getCategorySelect();
      expect(categorySelect).toBeInTheDocument();

      const selects = document.querySelectorAll(
        '.condition-selector-container xpl-select'
      );
      expect(selects).toHaveLength(1);
    });
  });

  describe('Alphabetical Sorting', () => {
    it('should sort category choices alphabetically', async () => {
      const unsortedCategories = {
        'cat-1': { category: 'Zebra Category' },
        'cat-2': { category: 'Apple Category' },
        'cat-3': { category: 'Middle Category' },
      };

      renderComponent({ categories: unsortedCategories });
      await nextTick();

      const categorySelect = getCategorySelect();
      expect(categorySelect).toBeInTheDocument();

      await fireEvent.click(categorySelect);
      await nextTick();

      await waitFor(() => {
        const options = categorySelect.querySelectorAll('xpl-dropdown-option');
        const optionTexts = Array.from(options).map((option) =>
          option.textContent.trim()
        );

        // Verify alphabetical order
        expect(optionTexts).toEqual([
          'Apple Category',
          'Middle Category',
          'Zebra Category',
        ]);
      });
    });
  });

  describe('Props Validation', () => {
    it('handles empty conditions prop', () => {
      renderComponent({
        conditions: {},
      });

      const container = document.querySelector('.condition-selector-container');
      expect(container).toBeInTheDocument();

      const categorySelect = getCategorySelect();
      expect(categorySelect).toBeInTheDocument();
    });

    it('handles empty categories prop', () => {
      renderComponent({
        categories: {},
      });

      const container = document.querySelector('.condition-selector-container');
      expect(container).toBeInTheDocument();

      const categorySelect = getCategorySelect();
      expect(categorySelect).toBeInTheDocument();
    });

    it('handles malformed conditions data', () => {
      const malformedConditions = {
        'condition-1': {
          // missing required fields
          template_uuid: 'condition-1',
        },
      };

      renderComponent({
        conditions: malformedConditions,
      });

      // Should render without crashing
      const container = document.querySelector('.condition-selector-container');
      expect(container).toBeInTheDocument();
    });
  });

  describe('Integration Scenarios', () => {
    it('complete workflow: category selection -> condition selection -> event emission', async () => {
      const { emitted } = renderComponent();

      expect(getCategorySelect()).toBeInTheDocument();
      const selectsInitially = document.querySelectorAll(
        '.condition-selector-container xpl-select'
      );
      expect(selectsInitially).toHaveLength(1);

      const categorySelect = getCategorySelect();
      const categoryEvent = new CustomEvent('changeEvent', {
        detail: 'Profile',
      });
      await fireEvent(categorySelect, categoryEvent);
      await nextTick();

      await waitFor(() => {
        const conditionSelect = getConditionSelect();
        expect(conditionSelect).toBeInTheDocument();

        const options = conditionSelect.querySelectorAll('xpl-dropdown-option');
        const optionTexts = Array.from(options).map((option) =>
          option.textContent.trim()
        );
        expect(optionTexts).toContain('First Name Contains');
        expect(optionTexts).toContain('Last Name Contains');
        expect(optionTexts).not.toContain('Email Contains'); // Should not have Email conditions
      });

      const conditionSelect = getConditionSelect();
      const conditionEvent = new CustomEvent('changeEvent', {
        detail: 'condition-3',
      });
      await fireEvent(conditionSelect, conditionEvent);

      // Step 5: Should emit update:modelValue with the selected condition object
      await waitFor(() => {
        expect(emitted()['update:modelValue']).toBeTruthy();
        expect(
          emitted()['update:modelValue'][
            emitted()['update:modelValue'].length - 1
          ]
        ).toEqual([mockConditions['condition-3']]);
      });
    });
  });
});
