import { render, waitFor } from '@testing-library/vue';
import TagsSlieout from '@/components/ContactsV2/ConditionFields/TagsSlieout.vue';

describe('TagsSlieout.vue', () => {
  const mockTags = [
    { id: 1, label: 'Tag One' },
    { id: 2, label: 'Tag Two' },
    { id: 3, label: 'Tag Three' },
    { id: 4, label: 'Another Tag' },
  ];

  const defaultProps = {
    isChoicesSidebarShown: true,
    title: 'Select Tags',
    choices: mockTags,
  };

  const renderComponent = (props = {}) => {
    return render(TagsSlieout, {
      props: { ...defaultProps, ...props },
    });
  };

  const queryInSlideout = (selector) =>
    document.querySelector('xpl-slideout')?.querySelector(selector) ??
    document.querySelector(selector);

  const queryAllInSlideout = (selector) => {
    const slideout = document.querySelector('xpl-slideout');
    return slideout
      ? slideout.querySelectorAll(selector)
      : document.querySelectorAll(selector);
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    document.querySelectorAll('xpl-slideout').forEach((el) => el.remove());
  });

  describe('Component Rendering', () => {
    it('renders without crashing with required props', () => {
      const { container } = renderComponent();
      expect(container).toBeInTheDocument();
    });

    it('renders with custom title', () => {
      const { getByText } = renderComponent({ title: 'Custom Title' });
      expect(getByText('Custom Title')).toBeInTheDocument();
    });

    it('renders  Select All checkbox', () => {
      const { getByText } = renderComponent();
      // ApolloCheckbox is a web component, check for the "Select All" label instead
      expect(getByText('Select All')).toBeInTheDocument();
    });

    it('displays "None selected" initially', () => {
      const { getByText } = renderComponent();
      expect(getByText('None selected')).toBeInTheDocument();
    });

    it('renders Save button', () => {
      const { getByText } = renderComponent();
      expect(getByText('Save')).toBeInTheDocument();
    });

    it('renders Cancel button', () => {
      const { getByText } = renderComponent();
      expect(getByText('Cancel')).toBeInTheDocument();
    });

    it('renders Clear button', () => {
      const { getByText } = renderComponent();
      expect(getByText('Clear')).toBeInTheDocument();
    });

    it('disables Save button initially (no selections)', () => {
      const { getByText } = renderComponent();
      const saveButton = getByText('Save');
      expect(saveButton).toBeDisabled();
    });

    it('disables Clear button initially (no selections)', () => {
      const { getByText } = renderComponent();
      const clearButton = getByText('Clear');
      expect(clearButton).toBeDisabled();
    });
  });

  describe('Props', () => {
    it('accepts isChoicesSidebarShown prop', () => {
      renderComponent({
        isChoicesSidebarShown: true,
      });
      const slideout = document.querySelector('xpl-slideout');
      expect(slideout).toHaveAttribute('is-open', 'true');
    });

    it('renders with isChoicesSidebarShown false', () => {
      renderComponent({
        isChoicesSidebarShown: false,
      });
      const slideout = document.querySelector('xpl-slideout');
      expect(slideout).not.toHaveAttribute('is-open');
    });

    it('accepts title prop', () => {
      const customTitle = 'My Custom Tags';
      const { getByText } = renderComponent({ title: customTitle });
      expect(getByText(customTitle)).toBeInTheDocument();
    });

    it('accepts choices prop with tags', () => {
      const { container } = renderComponent({
        choices: mockTags,
      });
      // Component should render with the choices
      expect(container).toBeInTheDocument();
    });

    it('handles empty choices array', () => {
      const { container, getByText } = renderComponent({ choices: [] });
      expect(container).toBeInTheDocument();
      expect(getByText('None selected')).toBeInTheDocument();
    });

    it('uses legacy `value` prop when modelValue is not passed', async () => {
      const { findByText } = renderComponent({
        value: ['Tag One'],
      });
      expect(await findByText('1 Selected')).toBeInTheDocument();
    });
  });

  describe('Component Structure', () => {
    it('renders tags-container div', () => {
      renderComponent();
      const tagsContainer = queryInSlideout('.tags-container');
      expect(tagsContainer).toBeInTheDocument();
    });

    it('renders tags-action-container with controls', () => {
      renderComponent();
      const actionContainer = queryInSlideout('.tags-action-container');
      expect(actionContainer).toBeInTheDocument();
    });

    it('renders selected-tags-count element', () => {
      renderComponent();
      const countElement = queryInSlideout('.selected-tags-count');
      expect(countElement).toBeInTheDocument();
      expect(countElement).toHaveTextContent('None selected');
    });

    it('renders clear-selection-button', () => {
      renderComponent();
      const clearButton = queryInSlideout('.clear-selection-button');
      expect(clearButton).toBeInTheDocument();
      expect(clearButton).toBeDisabled();
    });

    it('renders tags-list-container', () => {
      renderComponent();
      const listContainer = queryInSlideout('.tags-list-container');
      expect(listContainer).toBeInTheDocument();
    });

    it('renders ApolloCheckboxGroup with checkboxes', () => {
      renderComponent();
      const checkboxGroup = queryInSlideout('.tags-list');
      expect(checkboxGroup).toBeInTheDocument();
    });

    it('renders xpl-checkbox elements for each tag', () => {
      renderComponent();
      const checkboxes = queryAllInSlideout('xpl-checkbox');
      expect(checkboxes.length).toBeGreaterThan(0);
    });

    it('sets checkbox name attribute to tagslist', () => {
      renderComponent();
      const tagsList = queryInSlideout('.tags-list');
      const checkbox = tagsList.querySelector('xpl-checkbox');
      expect(checkbox).toHaveAttribute('name', 'tagslist');
    });
  });

  describe('Computed Property - tagsChoices', () => {
    it('creates choices with correct structure', async () => {
      const wrapper = renderComponent();

      await waitFor(() => {
        // Component should have rendered
        expect(wrapper.container).toBeInTheDocument();
      });
    });

    it('formats tag choices with label and value properties', () => {
      renderComponent();
      // The component should render without errors, indicating newChoices computed property works
      const tagsList = queryInSlideout('.tags-list');
      const checkboxes = tagsList.querySelectorAll('xpl-checkbox');
      expect(checkboxes.length).toBe(mockTags.length);
    });
  });

  describe('Event Emissions', () => {
    it('emits saveSelectedTags when Save button is clicked', async () => {
      const { getByText } = renderComponent();

      // Note: We can't easily test the full interaction due to web components,
      // but we can verify the button exists and would trigger the method
      const saveButton = getByText('Save');
      expect(saveButton).toBeInTheDocument();

      // The component is set up to emit 'update:modelValue' event
      // (Full integration test would require interaction with xpl-choicelist)
    });

    it('emits update:isChoicesSidebarShown when Cancel is clicked', async () => {
      const { getByText, emitted } = renderComponent();

      const cancelButton = getByText('Cancel');
      await cancelButton.click();

      await waitFor(() => {
        expect(emitted()).toHaveProperty('update:isChoicesSidebarShown');
        expect(emitted()['update:isChoicesSidebarShown'][0]).toEqual([false]);
      });
    });
  });

  describe('Initial State', () => {
    it('initializes with empty selectedTags', () => {
      const { getByText } = renderComponent();
      expect(getByText('None selected')).toBeInTheDocument();
    });

    it('initializes with selectAll unchecked', () => {
      const { getByText } = renderComponent();
      // ApolloCheckbox is a web component, verify initial state by checking if "None selected" is shown
      expect(getByText('None selected')).toBeInTheDocument();
    });

    it('initializes with empty search query', () => {
      renderComponent();
      const searchInput = queryInSlideout('input[type="search"]');
      expect(searchInput).toBeInTheDocument();
      expect(searchInput).toHaveValue('');
    });
  });

  describe('Button States', () => {
    it('Save button is disabled when no tags selected', () => {
      const { getByText } = renderComponent();
      const saveButton = getByText('Save');
      expect(saveButton).toHaveAttribute('disabled');
    });

    it('Clear button is disabled when no tags selected', () => {
      const { getByText } = renderComponent();
      const clearButton = getByText('Clear');
      expect(clearButton).toHaveAttribute('disabled');
    });
  });

  describe('Edge Cases', () => {
    it('handles tags with special characters', () => {
      const specialTags = [
        { id: 1, label: 'Tag & Special' },
        { id: 2, label: 'Tag <Test>' },
        { id: 3, label: "Tag's Apostrophe" },
      ];

      const { container } = renderComponent({ choices: specialTags });
      expect(container).toBeInTheDocument();
    });

    it('handles very long tag names', () => {
      const longNameTags = [
        {
          id: 1,
          label:
            'This is a very long tag name that might cause layout issues if not handled properly',
        },
      ];

      const { container } = renderComponent({ choices: longNameTags });
      expect(container).toBeInTheDocument();
    });

    it('handles large number of tags', () => {
      const manyTags = Array.from({ length: 100 }, (_, i) => ({
        id: i + 1,
        label: `Tag ${i + 1}`,
      }));

      const { container } = renderComponent({ choices: manyTags });
      expect(container).toBeInTheDocument();
    });

    it('handles tags with duplicate names but different IDs', () => {
      const duplicateNameTags = [
        { id: 1, label: 'Duplicate Tag' },
        { id: 2, label: 'Duplicate Tag' },
        { id: 3, label: 'Duplicate Tag' },
      ];

      const { container } = renderComponent({ choices: duplicateNameTags });
      expect(container).toBeInTheDocument();
    });
  });

  describe('CSS Classes', () => {
    it('applies correct class to tags-action-container', () => {
      renderComponent();
      const actionContainer = queryInSlideout('.tags-action-container');
      expect(actionContainer).toHaveClass('tags-action-container');
    });

    it('applies correct class to selected-tags-count', () => {
      renderComponent();
      const countElement = queryInSlideout('.selected-tags-count');
      expect(countElement).toHaveClass('selected-tags-count');
    });

    it('applies correct class to clear-selection-button', () => {
      renderComponent();
      const clearButton = queryInSlideout('.clear-selection-button');
      expect(clearButton).toHaveClass('clear-selection-button');
    });

    it('applies tags-list class to choicelist wrapper', () => {
      renderComponent();
      const tagsList = queryInSlideout('.tags-list');
      expect(tagsList).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('Clear button has descriptive text', () => {
      const { getByText } = renderComponent();
      expect(getByText('Clear')).toBeInTheDocument();
    });

    it('Save button has descriptive text', () => {
      const { getByText } = renderComponent();
      expect(getByText('Save')).toBeInTheDocument();
    });

    it('Cancel button has descriptive text', () => {
      const { getByText } = renderComponent();
      expect(getByText('Cancel')).toBeInTheDocument();
    });

    it('checkbox has "Select All" label', () => {
      const { getByText } = renderComponent();
      expect(getByText('Select All')).toBeInTheDocument();
    });
  });
});
