import ConditionSearchSlideout from '@/components/ContactsV2/ConditionSearchSlideout.vue';
import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import { nextTick } from 'vue';
/** Light-DOM stub so category titles are queryable (xpl-accordion keeps header in shadow). */
const ApolloAccordionStub = {
  name: 'ApolloAccordion',
  props: ['header', 'initialExpanded', 'borderType', 'size'],
  template:
    '<div class="accordion-stub" :data-header="header"><slot name="content" /></div>',
};

import { mockToastService } from 'tests/test-helpers';
// Mock the useToast composable
jest.mock('@/utils/useToast', () => ({
  useToast: () => ({
    toasts: [],
    addToast: jest.fn(),
    dismissToast: jest.fn(),
  }),
}));

// Mock conditions data that matches the actual structure expected by the component
const mockConditions = {
  'uuid-1': {
    template_uuid: 'uuid-1',
    name: 'Prospect Condition',
    category: 'First Test Category',
    category_id: 1,
  },
  'uuid-2': {
    template_uuid: 'uuid-2',
    name: 'Customer Condition',
    category: 'First Test Category',
    category_id: 1,
  },
  'uuid-3': {
    template_uuid: 'uuid-3',
    name: 'Uncategorized Condition',
    category: null,
    category_id: null,
  },
};

const renderComponent = (props = {}) => {
  const defaultProps = {
    conditions: mockConditions,
    modelValue: null,
    isSearchShown: true,
    ...props,
  };
  return render(ConditionSearchSlideout, {
    props: defaultProps,
    global: {
      provide: {
        toastService: mockToastService,
      },
      stubs: {
        ApolloAccordion: ApolloAccordionStub,
      },
    },
  });
};

/** Slideout content is teleported to document.body via ApolloSlideOut. */
const slideoutRoot = () => document.body;

describe('ConditionSearchSlideout.vue', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockToastService.addToast.mockClear();
  });

  describe('Rendering', () => {
    it('should render slideout and title', () => {
      renderComponent();
      expect(screen.getByText('Condition Search')).toBeInTheDocument();
    });

    it('should render search input', () => {
      renderComponent();
      expect(screen.getByPlaceholderText('Search')).toBeInTheDocument();
    });

    it('should show all groups and conditions by default', async () => {
      renderComponent();
      await nextTick();

      expect(
        slideoutRoot().querySelector('[data-header="First Test Category"]')
      ).toBeInTheDocument();
      expect(
        slideoutRoot().querySelector('[data-header="Uncategorized"]')
      ).toBeInTheDocument();

      // Check if conditions are rendered as radio options
      expect(screen.getByText('Prospect Condition')).toBeInTheDocument();
      expect(screen.getByText('Customer Condition')).toBeInTheDocument();
      expect(screen.getByText('Uncategorized Condition')).toBeInTheDocument();
    });

    it('should show selection status bar', () => {
      renderComponent();
      expect(screen.getByText('None Selected')).toBeInTheDocument();
      expect(screen.getByText('Clear')).toBeInTheDocument();
    });
  });

  describe('Search', () => {
    it('should filter conditions by search query', async () => {
      renderComponent();
      const searchInput = screen.getByPlaceholderText('Search');

      await fireEvent.update(searchInput, 'Prospect');
      expect(searchInput.value).toBe('Prospect');
      await waitFor(
        () => {
          expect(screen.getByText('Prospect Condition')).toBeInTheDocument();
          expect(
            screen.queryByText('Customer Condition')
          ).not.toBeInTheDocument();
        },
        { timeout: 500 }
      );
    });

    it('should show search info and hide list when query has no matches', async () => {
      renderComponent();
      const searchInput = screen.getByPlaceholderText('Search');

      await fireEvent.update(searchInput, 'nonexistent');

      await waitFor(
        () => {
          expect(
            screen.getByText(
              'Searching for: "nonexistent" - Found: 0 Conditions!'
            )
          ).toBeInTheDocument();
          expect(screen.getByText('None Selected')).toBeInTheDocument();
          expect(screen.getByText('Clear')).toBeInTheDocument();
          expect(
            screen.queryByText('Prospect Condition')
          ).not.toBeInTheDocument();
        },
        { timeout: 500 }
      );
    });

    it('should keep selection bar when search has no matches but a condition is selected', async () => {
      renderComponent({
        modelValue: mockConditions['uuid-1'].template_uuid,
      });
      await nextTick();

      const searchInput = screen.getByPlaceholderText('Search');
      await fireEvent.update(searchInput, 'nonexistent');

      await waitFor(
        () => {
          expect(
            screen.getByText(
              'Searching for: "nonexistent" - Found: 0 Conditions!'
            )
          ).toBeInTheDocument();
          expect(screen.getByText('1 Selected')).toBeInTheDocument();
          expect(screen.getByText('Clear')).toBeInTheDocument();
          expect(
            screen.queryByText('Prospect Condition')
          ).not.toBeInTheDocument();
          const selectHost = screen
            .getByText('Select Condition')
            .closest('xpl-button');
          expect(
            selectHost.disabled === false &&
              !selectHost.hasAttribute('disabled')
          ).toBe(true);
        },
        { timeout: 500 }
      );

      await fireEvent.update(searchInput, '');
      await waitFor(
        () => {
          const prospectRadio = slideoutRoot().querySelector(
            `input[type="radio"][value="${mockConditions['uuid-1'].template_uuid}"]`
          );
          expect(prospectRadio).toBeTruthy();
          expect(prospectRadio).toBeChecked();
        },
        { timeout: 500 }
      );
    });

    it('should keep selection when filtered results exclude the visible list', async () => {
      renderComponent({
        modelValue: mockConditions['uuid-2'].template_uuid,
      });
      await nextTick();

      const searchInput = screen.getByPlaceholderText('Search');
      await fireEvent.update(searchInput, 'Prospect');

      await waitFor(
        () => {
          expect(screen.getByText('Prospect Condition')).toBeInTheDocument();
          expect(screen.getByText('1 Selected')).toBeInTheDocument();
          const selectHost = screen
            .getByText('Select Condition')
            .closest('xpl-button');
          expect(
            selectHost.disabled === false &&
              !selectHost.hasAttribute('disabled')
          ).toBe(true);
        },
        { timeout: 500 }
      );
    });

    it('should show all conditions when search is empty', async () => {
      renderComponent();
      await nextTick();

      // All conditions should be visible
      expect(screen.getByText('Prospect Condition')).toBeInTheDocument();
      expect(screen.getByText('Customer Condition')).toBeInTheDocument();
      expect(screen.getByText('Uncategorized Condition')).toBeInTheDocument();
    });
  });

  describe('condition search Sorting', () => {
    it('should sort category groups alphabetically by title', async () => {
      const unsortedConditions = {
        'uuid-1': {
          template_uuid: 'uuid-1',
          name: 'Condition A',
          category: 'Zebra Category',
          category_id: 3,
        },
        'uuid-2': {
          template_uuid: 'uuid-2',
          name: 'Condition B',
          category: 'Alpha Category',
          category_id: 1,
        },
        'uuid-3': {
          template_uuid: 'uuid-3',
          name: 'Condition C',
          category: 'Middle Category',
          category_id: 2,
        },
      };

      renderComponent({ conditions: unsortedConditions });
      await nextTick();
      const alpha = slideoutRoot().querySelector(
        '[data-header="Alpha Category"]'
      );
      const middle = slideoutRoot().querySelector(
        '[data-header="Middle Category"]'
      );
      const zebra = slideoutRoot().querySelector(
        '[data-header="Zebra Category"]'
      );
      expect(
        alpha.compareDocumentPosition(middle) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
      expect(
        middle.compareDocumentPosition(zebra) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
    });

    it('should sort conditions alphabetically within each category group', async () => {
      const unsortedConditions = {
        'uuid-1': {
          template_uuid: 'uuid-1',
          name: 'Zebra Condition',
          category: 'Test Category',
          category_id: 1,
        },
        'uuid-2': {
          template_uuid: 'uuid-2',
          name: 'Alpha Condition',
          category: 'Test Category',
          category_id: 1,
        },
        'uuid-3': {
          template_uuid: 'uuid-3',
          name: 'Middle Condition',
          category: 'Test Category',
          category_id: 1,
        },
      };

      renderComponent({ conditions: unsortedConditions });
      await nextTick();

      // Get radio buttons in order (they should be rendered in sorted order)
      const radioButtons = slideoutRoot().querySelectorAll(
        'input[type="radio"]'
      );
      const radioValues = Array.from(radioButtons).map((radio) => radio.value);

      // Verify alphabetical order of conditions
      expect(radioValues).toEqual(['uuid-2', 'uuid-3', 'uuid-1']);
    });

    it('should maintain sorting after search filter is cleared', async () => {
      const unsortedConditions = {
        'uuid-1': {
          template_uuid: 'uuid-1',
          name: 'Zebra Condition',
          category: 'Test Category',
          category_id: 1,
        },
        'uuid-2': {
          template_uuid: 'uuid-2',
          name: 'Alpha Condition',
          category: 'Test Category',
          category_id: 1,
        },
      };

      renderComponent({ conditions: unsortedConditions });
      await nextTick();

      const searchInput = screen.getByPlaceholderText('Search');

      // Apply search filter
      await fireEvent.update(searchInput, 'Alpha');
      await nextTick();

      // Clear search filter
      await fireEvent.update(searchInput, '');
      await nextTick();

      // Verify sorting is maintained
      const radioButtons = slideoutRoot().querySelectorAll(
        'input[type="radio"]'
      );
      const radioValues = Array.from(radioButtons).map((radio) => radio.value);

      expect(radioValues).toEqual(['uuid-2', 'uuid-1']);
    });
  });

  describe('Grouping', () => {
    it('should group conditions by category correctly', async () => {
      renderComponent();
      await nextTick();

      expect(
        slideoutRoot().querySelector('[data-header="First Test Category"]')
      ).toBeInTheDocument();
      expect(
        slideoutRoot().querySelector('[data-header="Uncategorized"]')
      ).toBeInTheDocument();
    });

    it('should handle conditions with null category_id as Uncategorized', async () => {
      const conditionsWithNull = {
        'uuid-1': {
          template_uuid: 'uuid-1',
          name: 'Test Condition',
          category: null,
          category_id: null,
        },
      };

      renderComponent({ conditions: conditionsWithNull });
      await nextTick();

      expect(
        slideoutRoot().querySelector('[data-header="Uncategorized"]')
      ).toBeInTheDocument();
      expect(screen.getByText('Test Condition')).toBeInTheDocument();
    });
  });

  describe('Selection', () => {
    it('should show "None Selected" when nothing is selected', () => {
      renderComponent();
      expect(screen.getByText('None Selected')).toBeInTheDocument();
    });

    it('should show "1 Selected" when a condition is selected', async () => {
      renderComponent();
      await nextTick();

      // Find and click a radio button by value
      const radioButtons = slideoutRoot().querySelectorAll(
        'input[type="radio"]'
      );
      await fireEvent.click(radioButtons[0]);
      await nextTick();

      expect(screen.getByText('1 Selected')).toBeInTheDocument();
    });

    it('should clear selection when clear is clicked', async () => {
      renderComponent();
      await nextTick();

      // Select a condition first
      const radioButtons = slideoutRoot().querySelectorAll(
        'input[type="radio"]'
      );
      await fireEvent.click(radioButtons[0]);
      await nextTick();
      expect(screen.getByText('1 Selected')).toBeInTheDocument();

      // Click clear button
      const clearBtn = screen.getByText('Clear');
      await fireEvent.click(clearBtn);
      await nextTick();

      expect(screen.getByText('None Selected')).toBeInTheDocument();
    });

    it('should pre-select condition based on modelValue prop', async () => {
      renderComponent({
        modelValue: mockConditions['uuid-1'].template_uuid,
      });
      await nextTick();

      expect(screen.getByText('1 Selected')).toBeInTheDocument();
      const prospectRadio = slideoutRoot().querySelector(
        `input[type="radio"][value="${mockConditions['uuid-1'].template_uuid}"]`
      );
      expect(prospectRadio).toBeTruthy();
      expect(prospectRadio).toBeChecked();
    });
  });

  describe('Events', () => {
    it('should emit update:isSearchShown when slideout is closed', async () => {
      const { emitted } = renderComponent();

      const cancelBtn = screen.getByText('Cancel');
      await fireEvent.click(cancelBtn);

      expect(emitted()['update:isSearchShown']).toBeTruthy();
    });

    it('should emit update:isSearchShown when Cancel is clicked', async () => {
      const { emitted } = renderComponent();

      const cancelBtn = screen.getByText('Cancel');
      await fireEvent.click(cancelBtn);

      expect(emitted()['update:isSearchShown']).toBeTruthy();
    });

    it('should emit input and categoryUpdate when Select Condition is clicked', async () => {
      const { emitted } = renderComponent();
      await nextTick();

      // Select a condition
      // Conditions are sorted alphabetically, so 'Customer Condition' comes before 'Prospect Condition'
      const radioButtons = slideoutRoot().querySelectorAll(
        'input[type="radio"]'
      );
      await fireEvent.click(radioButtons[0]); // This selects 'Customer Condition' (first alphabetically)
      await nextTick();

      // Click Select Condition button
      const selectBtn = screen.getByText('Select Condition');
      await fireEvent.click(selectBtn);

      expect(emitted()['update:modelValue']).toBeTruthy();
      expect(emitted()['update:modelValue'][0]).toEqual(['uuid-2']);
      expect(emitted()['update:isSearchShown']).toBeTruthy();
    });

    it('should not emit events when Select Condition is clicked without selection', async () => {
      const { emitted } = renderComponent();

      const selectBtn = screen.getByText('Select Condition');
      await fireEvent.click(selectBtn);

      expect(emitted()['update:modelValue']).toBeFalsy();
      expect(emitted()['update:isSearchShown'][0][0]).toBeFalsy();
    });
  });

  describe('Button States', () => {
    it('should disable Select Condition button when no condition is selected', () => {
      renderComponent();
      const host = screen.getByText('Select Condition').closest('xpl-button');
      expect(host).toBeTruthy();
      expect(host.disabled === true || host.hasAttribute('disabled')).toBe(
        true
      );
    });

    it('should enable Select Condition button when a condition is selected', async () => {
      renderComponent();
      await nextTick();

      const radioButtons = slideoutRoot().querySelectorAll(
        'input[type="radio"]'
      );
      await fireEvent.click(radioButtons[0]);

      // Wait for reactivity to update the button state
      await waitFor(() => {
        const selectBtn = screen.getByText('Select Condition');
        expect(selectBtn).not.toBeDisabled();
      });
    });
  });
});
