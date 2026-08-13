import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/vue';
import ConditionCard from '@/components/ContactsV2/ConditionCard.vue';
import {
  mockToastService,
  createDefaultMocks,
  createProviderWrapper,
} from 'tests/test-helpers';
import {
  getConditionTemplate,
  generateConditionPayload,
  fetchMultiselectOptions,
} from '@/api/uia-segments.api';
import UiaSegmentsMock from '../../../mock-data/uia-segments.mock.js';

// Mock the API functions (keep real helpers like generateConditionStep for optional-step flows)
jest.mock('@/api/uia-segments.api', () => {
  const actual = jest.requireActual('@/api/uia-segments.api');
  return {
    ...actual,
    getConditionTemplate: jest.fn(),
    generateConditionPayload: jest.fn(),
    fetchMultiselectOptions: jest.fn(),
  };
});

describe('ConditionCard.vue', () => {
  let mockGetConditionTemplate;
  let mockGenerateConditionPayload;
  let mockFetchMultiselectOptions;

  const mockConditions = UiaSegmentsMock.conditions;
  const mockCategories = UiaSegmentsMock.categories;

  const mockConditionTemplate =
    UiaSegmentsMock.getConditionTemplate('template-1');
  const mockConditionTemplate2 =
    UiaSegmentsMock.getConditionTemplate('template-2');
  const mockConditionTemplate4 =
    UiaSegmentsMock.getConditionTemplate('template-4'); // Multiselect template
  const mockConditionTemplate5 =
    UiaSegmentsMock.getConditionTemplate('template-5'); // Timeframe template

  const mockGeneratedCondition =
    UiaSegmentsMock.generateConditionPayload('template-1');

  const mockMultiselectOptions = [
    { name: 'Option 1', id: 1 },
    { name: 'Option 2', id: 2 },
    { name: 'Option 3', id: 3 },
  ];

  const defaultProps = {
    modelValue: UiaSegmentsMock.createRule(),
    conditions: mockConditions,
    categories: mockCategories,
  };

  const renderComponent = (props = {}) => {
    const mergedProps = { ...defaultProps, ...props };
    const testWrapper = createProviderWrapper(
      ConditionCard,
      { toastService: mockToastService },
      '<ConditionCard v-bind="$attrs" @input="$emit(\'input\', $event)" @update:modelValue="$emit(\'update:modelValue\', $event)" @onDelete="$emit(\'onDelete\', $event)" />'
    );
    return render(testWrapper, {
      ...createDefaultMocks(),
      props: mergedProps,
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockToastService.addToast.mockClear();
    mockGetConditionTemplate = getConditionTemplate;
    mockGenerateConditionPayload = generateConditionPayload;
    mockFetchMultiselectOptions = fetchMultiselectOptions;

    // Return appropriate template based on what was requested
    mockGetConditionTemplate.mockImplementation(({ templateUuid }) => {
      if (templateUuid === 'template-2') {
        return Promise.resolve(mockConditionTemplate2);
      }
      if (templateUuid === 'template-4') {
        return Promise.resolve(mockConditionTemplate4);
      }
      if (templateUuid === 'template-5') {
        return Promise.resolve(mockConditionTemplate5);
      }
      return Promise.resolve(mockConditionTemplate);
    });

    mockGenerateConditionPayload.mockReturnValue(mockGeneratedCondition);
    mockFetchMultiselectOptions.mockResolvedValue(mockMultiselectOptions);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Visual tests', () => {
    it('When condition is not selected, rule title should be "Condition"', () => {
      const { container } = renderComponent();

      const ruleTitle = container
        .querySelector('.rule-title')
        .textContent.trim();
      expect(ruleTitle).toBe('Condition');
    });

    it('When condition is not selected, shows Reset disabled and Remove enabled', () => {
      const { container } = renderComponent();

      const conditionActions = container.querySelector(
        '.condition-card-actions'
      );
      expect(conditionActions).toBeInTheDocument();
      expect(screen.getAllByText('Remove')).toHaveLength(2);
      expect(screen.getAllByText('Reset')).toHaveLength(2);

      const resetTrigger = within(conditionActions)
        .getAllByText(/Reset/)[0]
        .closest('xpl-button');
      const removeTrigger = within(conditionActions)
        .getAllByText(/Remove/)[0]
        .closest('xpl-button');

      expect(resetTrigger).toHaveAttribute('disabled', 'true');
      expect(removeTrigger).not.toHaveAttribute('disabled');
    });

    it('Updates rule title with condition category and name when condition is selected', async () => {
      const value = UiaSegmentsMock.createRule('condition-2');
      const { container } = renderComponent({ modelValue: value });

      await waitFor(() => {
        expect(mockGetConditionTemplate).toHaveBeenCalled();
      });
      // Wait for loading to complete - header should be visible
      await waitFor(() => {
        const header = container.querySelector('.condition-card-header');
        expect(header).toBeInTheDocument();
      });
      await waitFor(() => {
        const ruleTitle = container.querySelector('.rule-title');
        expect(ruleTitle).toBeInTheDocument();
        expect(ruleTitle.textContent).toContain('Demographics');
        expect(ruleTitle.textContent).toContain('Age Greater Than');
      });
    });
  });

  describe('conditionMetadata computed property', () => {
    it('renders the basic component structure', () => {
      const { container } = renderComponent();

      const conditionCard = container.querySelector('.condition-builder-card');
      expect(conditionCard).toBeInTheDocument();

      const ruleTitle = container.querySelector('.rule-title');
      expect(ruleTitle).toBeInTheDocument();
      expect(ruleTitle).toHaveTextContent('Condition');
    });

    it('renders ConditionSelector component when condition is not chosen', () => {
      const { container } = renderComponent();

      // The ConditionSelector should be rendered with its container class
      const conditionSelectorContainer = container.querySelector(
        '.condition-selector-container'
      );
      expect(conditionSelectorContainer).toBeInTheDocument();

      // The uia-field-input div should not be rendered when no condition is set
      const fieldInput = container.querySelector('.uia-field-input');
      expect(fieldInput).not.toBeInTheDocument();
    });

    it('Hides ConditionSelector component and renders condition-steps when condition is already selected', async () => {
      const value = UiaSegmentsMock.createRuleWithCondition('condition-2', [
        {
          type: 'radio',
          step: 1,
          external_id: 'age_field',
          selected_option: { option_id: 'age', name: 'Age' },
        },
      ]);
      const { container } = renderComponent({ modelValue: value });

      // Wait for condition template to load
      await waitFor(() => {
        expect(mockGetConditionTemplate).toHaveBeenCalled();
      });

      // Wait for the condition steps to render
      await waitFor(() => {
        const uiaFieldInput = container.querySelector('.uia-field-input');
        expect(uiaFieldInput).toBeInTheDocument();
      });

      // Wait for loading to complete so header is visible
      await waitFor(() => {
        const header = container.querySelector('.condition-card-header');
        expect(header).toBeInTheDocument();
      });

      const conditionSelectorContainer = container.querySelector(
        '.condition-selector-container'
      );
      expect(conditionSelectorContainer).not.toBeInTheDocument();

      // should show condition card actions as well
      const conditionActions = container.querySelector(
        '.condition-card-actions'
      );
      expect(conditionActions).toBeInTheDocument();
    });

    it('Renders condition card actions and buttons when condition is not null', async () => {
      const valueWithCondition = UiaSegmentsMock.createRule('condition-2');
      const { container } = renderComponent({
        modelValue: valueWithCondition,
      });

      // Wait for template to load
      await waitFor(() => {
        expect(mockGetConditionTemplate).toHaveBeenCalled();
      });

      // Wait for loading to complete so header is visible
      await waitFor(() => {
        const header = container.querySelector('.condition-card-header');
        expect(header).toBeInTheDocument();
      });

      const conditionActions = container.querySelector(
        '.condition-card-actions'
      );
      expect(conditionActions).toBeInTheDocument();

      // Check that the buttons are present inside ConfirmPopovers.
      // Each ConfirmPopover renders "Reset"/"Remove" twice: in the trigger slot and in the confirm action button.
      expect(screen.getAllByText('Reset')).toHaveLength(2);
      expect(screen.getAllByText('Remove')).toHaveLength(2);

      const resetTrigger = within(conditionActions)
        .getAllByText(/Reset/)[0]
        .closest('xpl-button');
      expect(resetTrigger).not.toHaveAttribute('disabled');
    });
  });

  describe('Component Integration', () => {
    it('renders with different condition metadata correctly', () => {
      const valueWithCondition2 = UiaSegmentsMock.createRule('condition-2');

      const { container } = renderComponent({
        modelValue: valueWithCondition2,
      });

      const conditionCard = container.querySelector('.condition-builder-card');
      expect(conditionCard).toBeInTheDocument();
    });
  });

  describe('Condition Template Loading and Updates', () => {
    it('should load condition template on mount when condition is already selected', async () => {
      const valueWithCondition = UiaSegmentsMock.createRule('condition-1');

      renderComponent({ modelValue: valueWithCondition });

      await waitFor(() => {
        expect(mockGetConditionTemplate).toHaveBeenCalledWith({
          templateUuid: 'template-1',
          versionUuid: 'version-1',
        });
      });

      expect(mockToastService.addToast).not.toHaveBeenCalled();
    });

    it('should update condition with new steps and values when template is loaded', async () => {
      const valueWithCondition = UiaSegmentsMock.createRule('condition-1');

      const { emitted } = renderComponent({ modelValue: valueWithCondition });

      await waitFor(() => {
        expect(mockGetConditionTemplate).toHaveBeenCalledWith({
          templateUuid: 'template-1',
          versionUuid: 'version-1',
        });
      });

      await waitFor(() => {
        expect(mockGenerateConditionPayload).toHaveBeenCalledWith(
          mockConditionTemplate
        );
      });

      // Verify that v-model is updated with the new condition
      expect(emitted()['update:modelValue']).toBeTruthy();
      const latest = emitted()['update:modelValue'].at(-1);
      expect(latest[0].condition).toEqual(mockGeneratedCondition);
    });

    it('should show loading state while fetching condition template', async () => {
      // Use createRuleWithCondition so we have steps from the start
      // This allows us to test the loading state without needing to simulate parent prop updates
      const valueWithCondition = UiaSegmentsMock.createRuleWithCondition(
        'condition-1',
        [
          {
            type: 'radio',
            step: 1,
            external_id: 'email_field',
            selected_option: { option_id: 'email', name: 'Email Address' },
          },
        ]
      );

      let resolveTemplate;
      const templatePromise = new Promise((resolve) => {
        resolveTemplate = resolve;
      });
      mockGetConditionTemplate.mockReturnValueOnce(templatePromise);

      const { container } = renderComponent({ modelValue: valueWithCondition });

      // Should show loading state with skeleton loaders
      await waitFor(() => {
        const skeletonRow = container.querySelector('.uia-condition-row');
        expect(skeletonRow).toBeInTheDocument();
        // Check for skeleton loaders (4 in header + 4 in steps row = 8 total)
        const skeletonLabels = container.querySelectorAll('.xpl-skeleton');
        expect(skeletonLabels).toHaveLength(8);
      });

      // Resolve the template loading
      resolveTemplate(mockConditionTemplate);

      await waitFor(() => {
        expect(mockGetConditionTemplate).toHaveBeenCalledWith({
          templateUuid: 'template-1',
          versionUuid: 'version-1',
        });
      });

      // After loading completes, should show the actual condition steps
      await waitFor(() => {
        const conditionSteps = container.querySelector('.uia-condition-steps');
        expect(conditionSteps).toBeInTheDocument();
        // Header should be visible when loading is complete
        const header = container.querySelector('.condition-card-header');
        expect(header).toBeInTheDocument();
        // Skeleton loaders should be gone after loading completes
        expect(container.querySelectorAll('.xpl-skeleton')).toHaveLength(0);
      });
    });

    it('should handle template loading errors gracefully', async () => {
      const consoleErrorSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => {});
      const valueWithCondition = UiaSegmentsMock.createRule('condition-1');

      // Mock template loading failure
      mockGetConditionTemplate.mockRejectedValueOnce(
        new Error('Template not found')
      );

      try {
        const { container } = renderComponent({
          modelValue: valueWithCondition,
        });

        // The component should still render even if template loading fails
        const conditionCard = container.querySelector(
          '.condition-builder-card'
        );
        expect(conditionCard).toBeInTheDocument();

        await waitFor(() => {
          expect(mockGetConditionTemplate).toHaveBeenCalledWith({
            templateUuid: 'template-1',
            versionUuid: 'version-1',
          });
        });

        await waitFor(() => {
          expect(mockToastService.addToast).toHaveBeenCalledWith({
            title: 'Failed to load condition template',
            caption: 'Template not found',
            variant: 'warning',
          });
        });
      } finally {
        consoleErrorSpy.mockRestore();
      }
    });

    it('does not crash when template load fails but the rule already has steps', async () => {
      const consoleErrorSpy = jest
        .spyOn(console, 'error')
        .mockImplementation(() => {});

      mockGetConditionTemplate.mockRejectedValueOnce(
        new Error('Template not found')
      );

      const valueWithCondition = UiaSegmentsMock.createRuleWithCondition(
        'condition-1',
        [
          {
            type: 'radio',
            step: 1,
            external_id: 'email_field',
            selected_option: { option_id: 'email', name: 'Email Address' },
          },
        ]
      );

      try {
        const { container } = renderComponent({
          modelValue: valueWithCondition,
        });

        await waitFor(() => {
          expect(mockToastService.addToast).toHaveBeenCalledWith({
            title: 'Failed to load condition template',
            caption: 'Template not found',
            variant: 'warning',
          });
        });

        await waitFor(() => {
          expect(
            container.querySelector('.uia-condition-row')
          ).not.toBeInTheDocument();
        });

        expect(
          container.querySelector('.condition-builder-card')
        ).toBeInTheDocument();
      } finally {
        consoleErrorSpy.mockRestore();
      }
    });

    it('should render condition steps when template is loaded', async () => {
      const valueWithCondition = UiaSegmentsMock.createRuleWithCondition(
        'condition-1',
        [
          {
            type: 'radio',
            step: 1,
            external_id: 'email_field',
            selected_option: { option_id: 'email', name: 'Email Address' },
          },
        ]
      );

      const { container } = renderComponent({ modelValue: valueWithCondition });

      await waitFor(() => {
        expect(mockGetConditionTemplate).toHaveBeenCalledWith({
          templateUuid: 'template-1',
          versionUuid: 'version-1',
        });
      });

      // The condition steps should be displayed
      await waitFor(() => {
        const conditionSteps = container.querySelector('.uia-condition-steps');
        expect(conditionSteps).toBeInTheDocument();
      });
    });

    it('should update condition steps when user modifies field values', async () => {
      const valueWithCondition = UiaSegmentsMock.createRuleWithCondition(
        'condition-1',
        [
          {
            type: 'radio',
            step: 1,
            external_id: 'email_field',
            selected_option: { option_id: 'email', name: 'Email Address' },
          },
        ]
      );

      const { container } = renderComponent({ modelValue: valueWithCondition });

      await waitFor(() => {
        expect(mockGetConditionTemplate).toHaveBeenCalledWith({
          templateUuid: 'template-1',
          versionUuid: 'version-1',
        });
      });

      // The condition steps should be displayed
      await waitFor(() => {
        const conditionSteps = container.querySelector('.uia-condition-steps');
        expect(conditionSteps).toBeInTheDocument();
      });

      // Verify that the condition steps are rendered with the correct structure
      const fieldLabels = container.querySelectorAll('.uia-field-label');
      expect(fieldLabels).toHaveLength(1);
      expect(fieldLabels[0]).toHaveTextContent('Email having field');

      // make sure suffix is also shown
      const fieldInupt = container.querySelectorAll('.uia-field-input');
      expect(fieldInupt).toHaveLength(1);
      expect(fieldInupt[0]).toHaveTextContent('as a suffix');
    });

    it('should show prefix when available and fall back to name otherwise', async () => {
      // remove prefix from the first step to test fallback to name
      mockGetConditionTemplate.mockImplementationOnce(() => {
        const conditionTemplate =
          UiaSegmentsMock.conditionTemplates['template-1'];
        conditionTemplate.condition_template_version.steps[0].prefix = null;
        return Promise.resolve(conditionTemplate);
      });

      const valueWithCondition = UiaSegmentsMock.createRuleWithCondition(
        'condition-1',
        [
          {
            type: 'radio',
            step: 1,
            external_id: 'email_field',
            selected_option: { option_id: 'email', name: 'Email Address' },
          },
        ]
      );

      const { container } = renderComponent({ modelValue: valueWithCondition });

      await waitFor(() => expect(mockGetConditionTemplate).toHaveBeenCalled());
      await waitFor(() => {
        const conditionSteps = container.querySelector('.uia-condition-steps');
        expect(conditionSteps).toBeInTheDocument();
      });

      // Verify that the condition steps are rendered with the correct structure
      const fieldLabels = container.querySelectorAll('.uia-field-label');
      expect(fieldLabels).toHaveLength(1);
      expect(fieldLabels[0]).toHaveTextContent('Email Field');
    });

    it('should reset condition when reset button is clicked', async () => {
      const valueWithCondition = UiaSegmentsMock.createRuleWithCondition(
        'condition-1',
        [
          {
            type: 'radio',
            step: 1,
            external_id: 'email_field',
            selected_option: { option_id: 'email', name: 'Email Address' },
          },
        ]
      );

      const { emitted } = renderComponent({
        modelValue: valueWithCondition,
      });

      await waitFor(() => {
        expect(mockGetConditionTemplate).toHaveBeenCalled();
      });

      await waitFor(() => {
        expect(screen.getAllByText(/Reset/).length).toBeGreaterThanOrEqual(1);
      });

      // Reset popover: trigger opens it, confirm button executes action
      const resetButtons = screen.getAllByText(/Reset/);
      await fireEvent.click(resetButtons[0]); // Trigger
      const resetPopover = screen
        .getByText(/Reset this condition/)
        .closest('xpl-popover');
      const confirmBtn = within(resetPopover).getByRole('button', {
        name: /Reset/,
      });
      await fireEvent.click(confirmBtn);

      expect(emitted()['update:modelValue']).toBeTruthy();
      const latest = emitted()['update:modelValue'].at(-1);
      expect(latest[0].condition).toBeNull();
    });
  });

  describe('Component events', () => {
    it('emits onDelete event when delete action is confirmed', async () => {
      const valueWithCondition = UiaSegmentsMock.createRule('condition-2');
      const { emitted } = renderComponent({
        modelValue: valueWithCondition,
      });

      await waitFor(() => {
        expect(mockGetConditionTemplate).toHaveBeenCalled();
      });

      await waitFor(() => {
        expect(screen.getAllByText(/Remove/).length).toBeGreaterThanOrEqual(1);
      });

      // Remove popover: trigger opens it, confirm button executes action
      const removeButtons = screen.getAllByText(/Remove/);
      await fireEvent.click(removeButtons[0]); // Trigger
      const removePopover = screen
        .getByText(/Are you sure you want to remove this condition/)
        .closest('xpl-popover');
      const confirmBtn = within(removePopover).getByRole('button', {
        name: /Remove/,
      });
      await fireEvent.click(confirmBtn);

      expect(emitted().onDelete).toBeTruthy();
    });

    it('emits update:modelValue with null condition when reset action is confirmed', async () => {
      const valueWithCondition = UiaSegmentsMock.createRuleWithCondition(
        'condition-2',
        [
          {
            type: 'radio',
            step: 1,
            external_id: 'age_field',
            selected_option: { option_id: 'age', name: 'Age' },
          },
        ]
      );
      const { emitted } = renderComponent({
        modelValue: valueWithCondition,
      });

      await waitFor(() => {
        expect(mockGetConditionTemplate).toHaveBeenCalled();
      });

      await waitFor(() => {
        expect(screen.getAllByText(/Reset/).length).toBeGreaterThanOrEqual(1);
      });

      // Reset popover: trigger opens it, confirm button executes action
      const resetButtons = screen.getAllByText(/Reset/);
      await fireEvent.click(resetButtons[0]); // Trigger
      const resetPopover = screen
        .getByText(/Reset this condition/)
        .closest('xpl-popover');
      const confirmBtn = within(resetPopover).getByRole('button', {
        name: /Reset/,
      });
      await fireEvent.click(confirmBtn);

      expect(emitted()['update:modelValue']).toBeTruthy();
      const updates = emitted()['update:modelValue'];
      const latest = updates[updates.length - 1];
      expect(latest).toBeTruthy();
      expect(latest[0].condition).toBeNull();
    });
  });

  describe('Optional steps', () => {
    const cloneTemplate = (templateUuid) =>
      JSON.parse(
        JSON.stringify(UiaSegmentsMock.getConditionTemplate(templateUuid))
      );

    const templateWithOptionalSecondStep = () => {
      const tpl = cloneTemplate('template-1');
      const first = tpl.condition_template_version.steps[0];
      tpl.condition_template_version.steps = [
        first,
        {
          type: 'radio',
          step: 2,
          external_id: 'optional_subject_field',
          name: 'Optional Subject Filter',
          prefix: 'Subject filter',
          suffix: '',
          optional: true,
          options: first.options,
          default: { option_id: 'subject' },
        },
      ];
      return tpl;
    };

    /** Two required steps in schema but payload missing one — count diverges from optional add list */
    const templateWithTwoRequiredSteps = () => {
      const tpl = cloneTemplate('template-1');
      const first = tpl.condition_template_version.steps[0];
      tpl.condition_template_version.steps = [
        first,
        {
          type: 'radio',
          step: 2,
          external_id: 'second_required_field',
          name: 'Second required',
          prefix: 'Second',
          suffix: '',
          options: first.options,
          default: { option_id: 'subject' },
        },
      ];
      return tpl;
    };

    it('shows Add new filter when the template has optional steps not yet applied', async () => {
      mockGetConditionTemplate.mockImplementationOnce(() =>
        Promise.resolve(templateWithOptionalSecondStep())
      );

      const valueWithCondition = UiaSegmentsMock.createRuleWithCondition(
        'condition-1',
        [
          {
            type: 'radio',
            step: 1,
            external_id: 'email_field',
            selected_option: { option_id: 'email', name: 'Email Address' },
          },
        ]
      );

      renderComponent({ modelValue: valueWithCondition });

      await waitFor(() => {
        expect(mockGetConditionTemplate).toHaveBeenCalled();
      });

      await waitFor(() => {
        expect(
          screen.getByRole('button', { name: /Add new filter/i })
        ).toBeInTheDocument();
      });
    });

    it('does not show Add new filter when extra schema steps are not optional addable filters', async () => {
      mockGetConditionTemplate.mockImplementationOnce(() =>
        Promise.resolve(templateWithTwoRequiredSteps())
      );

      const valueWithCondition = UiaSegmentsMock.createRuleWithCondition(
        'condition-1',
        [
          {
            type: 'radio',
            step: 1,
            external_id: 'email_field',
            selected_option: { option_id: 'email', name: 'Email Address' },
          },
        ]
      );

      const { container } = renderComponent({ modelValue: valueWithCondition });

      await waitFor(() => {
        expect(mockGetConditionTemplate).toHaveBeenCalled();
      });

      await waitFor(() => {
        expect(
          container.querySelector('.uia-condition-steps')
        ).toBeInTheDocument();
      });

      expect(
        screen.queryByRole('button', { name: /Add new filter/i })
      ).not.toBeInTheDocument();
    });

    it('does not show Add new filter when optional steps are hidden', async () => {
      const tpl = templateWithOptionalSecondStep();
      tpl.condition_template_version.steps[1].hidden = true;

      mockGetConditionTemplate.mockImplementationOnce(() =>
        Promise.resolve(tpl)
      );

      const valueWithCondition = UiaSegmentsMock.createRuleWithCondition(
        'condition-1',
        [
          {
            type: 'radio',
            step: 1,
            external_id: 'email_field',
            selected_option: { option_id: 'email', name: 'Email Address' },
          },
        ]
      );

      const { container } = renderComponent({ modelValue: valueWithCondition });

      await waitFor(() => {
        expect(mockGetConditionTemplate).toHaveBeenCalled();
      });

      await waitFor(() => {
        expect(
          container.querySelector('.uia-condition-steps')
        ).toBeInTheDocument();
      });

      expect(
        screen.queryByRole('button', { name: /Add new filter/i })
      ).not.toBeInTheDocument();
    });

    it('does not show Add new filter when every optional step is already present', async () => {
      mockGetConditionTemplate.mockImplementationOnce(() =>
        Promise.resolve(templateWithOptionalSecondStep())
      );

      const valueWithCondition = UiaSegmentsMock.createRuleWithCondition(
        'condition-1',
        [
          {
            type: 'radio',
            step: 1,
            external_id: 'email_field',
            selected_option: { option_id: 'email', name: 'Email Address' },
          },
          {
            type: 'radio',
            step: 2,
            external_id: 'optional_subject_field',
            selected_option: { option_id: 'subject', name: 'Subject Line' },
          },
        ]
      );

      const { container } = renderComponent({ modelValue: valueWithCondition });

      await waitFor(() => {
        expect(mockGetConditionTemplate).toHaveBeenCalled();
      });

      await waitFor(() => {
        expect(
          container.querySelector('.uia-condition-steps')
        ).toBeInTheDocument();
      });

      expect(
        screen.queryByRole('button', { name: /Add new filter/i })
      ).not.toBeInTheDocument();
    });

    it('labels optional rows with "and" and keeps prefix labels for required rows', async () => {
      mockGetConditionTemplate.mockImplementationOnce(() =>
        Promise.resolve(templateWithOptionalSecondStep())
      );

      const valueWithCondition = UiaSegmentsMock.createRuleWithCondition(
        'condition-1',
        [
          {
            type: 'radio',
            step: 1,
            external_id: 'email_field',
            selected_option: { option_id: 'email', name: 'Email Address' },
          },
          {
            type: 'radio',
            step: 2,
            external_id: 'optional_subject_field',
            selected_option: { option_id: 'subject', name: 'Subject Line' },
          },
        ]
      );

      const { container } = renderComponent({ modelValue: valueWithCondition });

      await waitFor(() => {
        expect(mockGetConditionTemplate).toHaveBeenCalled();
      });

      await waitFor(() => {
        const labels = container.querySelectorAll('.uia-field-label');
        expect(labels).toHaveLength(2);
        expect(labels[0]).toHaveTextContent('Email having field');
        expect(labels[1]).toHaveTextContent('and');
      });
    });

    it('appends an optional step and emits update:modelValue when choosing from the dropdown', async () => {
      mockGetConditionTemplate.mockImplementationOnce(() =>
        Promise.resolve(templateWithOptionalSecondStep())
      );

      const valueWithCondition = UiaSegmentsMock.createRuleWithCondition(
        'condition-1',
        [
          {
            type: 'radio',
            step: 1,
            external_id: 'email_field',
            selected_option: { option_id: 'email', name: 'Email Address' },
          },
        ]
      );

      const { emitted } = renderComponent({ modelValue: valueWithCondition });

      await waitFor(() => {
        expect(mockGetConditionTemplate).toHaveBeenCalled();
      });

      await waitFor(() => {
        expect(
          screen.getByRole('button', { name: /Add new filter/i })
        ).toBeInTheDocument();
      });

      await fireEvent.click(
        screen.getByRole('button', { name: /Add new filter/i })
      );

      await waitFor(() => {
        expect(screen.getByText('Optional Subject Filter')).toBeInTheDocument();
      });

      await fireEvent.click(screen.getByText('Optional Subject Filter'));

      await waitFor(() => {
        expect(emitted()['update:modelValue']).toBeTruthy();
        const lastRule = emitted()['update:modelValue'].at(-1)[0];
        expect(lastRule.condition.steps).toHaveLength(2);
        expect(lastRule.condition.steps[1].external_id).toBe(
          'optional_subject_field'
        );
      });
    });

    it('removes an optional step after confirming remove in the row popover', async () => {
      mockGetConditionTemplate.mockImplementationOnce(() =>
        Promise.resolve(templateWithOptionalSecondStep())
      );

      const valueWithCondition = UiaSegmentsMock.createRuleWithCondition(
        'condition-1',
        [
          {
            type: 'radio',
            step: 1,
            external_id: 'email_field',
            selected_option: { option_id: 'email', name: 'Email Address' },
          },
          {
            type: 'radio',
            step: 2,
            external_id: 'optional_subject_field',
            selected_option: { option_id: 'subject', name: 'Subject Line' },
          },
        ]
      );

      const { container, emitted } = renderComponent({
        modelValue: valueWithCondition,
      });

      await waitFor(() => {
        expect(mockGetConditionTemplate).toHaveBeenCalled();
      });

      await waitFor(() => {
        expect(
          container.querySelector('.uia-condition-steps')
        ).toBeInTheDocument();
      });

      const optionalControls = [
        ...container.querySelectorAll('.uia-field-controls'),
      ].find((el) => el.querySelector('xpl-popover'));
      expect(optionalControls).toBeTruthy();

      const triggerRoot =
        optionalControls.querySelector('[slot="trigger"]') || optionalControls;
      const trashTrigger =
        triggerRoot.querySelector('apollo-button') ||
        triggerRoot.querySelector('button') ||
        triggerRoot;

      await fireEvent.click(trashTrigger);

      const removeStepPopover = screen
        .getByText(/Are you sure you want to remove this step\?/)
        .closest('xpl-popover');
      expect(removeStepPopover).toBeTruthy();

      const confirmBtn = within(removeStepPopover).getByRole('button', {
        name: /^Remove$/,
      });
      await fireEvent.click(confirmBtn);

      await waitFor(() => {
        const updates = emitted()['update:modelValue'];
        expect(updates).toBeTruthy();
        const lastRule = updates.at(-1)[0];
        expect(lastRule.condition.steps).toHaveLength(1);
        expect(lastRule.condition.steps[0].external_id).toBe('email_field');
      });
    });
  });

  describe('Step hidden property', () => {
    const cloneTemplate = (templateUuid) =>
      JSON.parse(
        JSON.stringify(UiaSegmentsMock.getConditionTemplate(templateUuid))
      );

    it('does not render condition step rows when step.hidden is true', async () => {
      mockGetConditionTemplate.mockImplementationOnce(() => {
        const tpl = cloneTemplate('template-1');
        tpl.condition_template_version.steps[0].hidden = true;
        return Promise.resolve(tpl);
      });

      const valueWithCondition = UiaSegmentsMock.createRuleWithCondition(
        'condition-1',
        [
          {
            type: 'radio',
            step: 1,
            external_id: 'email_field',
            selected_option: { option_id: 'email', name: 'Email Address' },
          },
        ]
      );

      const { container } = renderComponent({ modelValue: valueWithCondition });

      await waitFor(() => {
        expect(mockGetConditionTemplate).toHaveBeenCalled();
      });

      await waitFor(() => {
        expect(
          container.querySelector('.uia-condition-steps')
        ).toBeInTheDocument();
      });

      expect(container.querySelectorAll('.uia-field-label')).toHaveLength(0);
      expect(container.querySelectorAll('.uia-field-input')).toHaveLength(0);
    });

    it('renders only non-hidden steps when template has multiple steps', async () => {
      mockGetConditionTemplate.mockImplementationOnce(() => {
        const tpl = cloneTemplate('template-1');
        const first = tpl.condition_template_version.steps[0];
        tpl.condition_template_version.steps = [
          { ...first, step: 1, hidden: false },
          {
            type: 'radio',
            step: 2,
            external_id: 'subject_field',
            name: 'Subject Field',
            prefix: 'Should not appear in DOM',
            suffix: '',
            hidden: true,
            options: first.options,
            default: { option_id: 'subject' },
          },
        ];
        return Promise.resolve(tpl);
      });

      const valueWithCondition = UiaSegmentsMock.createRuleWithCondition(
        'condition-1',
        [
          {
            type: 'radio',
            step: 1,
            external_id: 'email_field',
            selected_option: { option_id: 'email', name: 'Email Address' },
          },
          {
            type: 'radio',
            step: 2,
            external_id: 'subject_field',
            selected_option: { option_id: 'subject', name: 'Subject Line' },
          },
        ]
      );

      const { container } = renderComponent({ modelValue: valueWithCondition });

      await waitFor(() => {
        expect(mockGetConditionTemplate).toHaveBeenCalled();
      });

      await waitFor(() => {
        const labels = container.querySelectorAll('.uia-field-label');
        expect(labels).toHaveLength(1);
        expect(labels[0]).toHaveTextContent('Email having field');
      });

      expect(
        screen.queryByText('Should not appear in DOM')
      ).not.toBeInTheDocument();
    });

    it('does not render step rows when schema entry is missing for the step', async () => {
      mockGetConditionTemplate.mockImplementationOnce(() =>
        Promise.resolve(cloneTemplate('template-1'))
      );

      const valueWithCondition = UiaSegmentsMock.createRuleWithCondition(
        'condition-1',
        [
          {
            type: 'radio',
            step: 1,
            external_id: 'email_field',
            selected_option: { option_id: 'email', name: 'Email Address' },
          },
          {
            type: 'radio',
            step: 2,
            external_id: 'orphan_step',
            selected_option: { option_id: 'subject', name: 'Subject Line' },
          },
        ]
      );

      const { container } = renderComponent({ modelValue: valueWithCondition });

      await waitFor(() => {
        expect(mockGetConditionTemplate).toHaveBeenCalled();
      });

      await waitFor(() => {
        const labels = container.querySelectorAll('.uia-field-label');
        expect(labels).toHaveLength(1);
        expect(labels[0]).toHaveTextContent('Email having field');
      });

      expect(container.querySelectorAll('.uia-field-input')).toHaveLength(1);
    });
  });

  describe('TimeframeField Integration', () => {
    it('should render TimeframeField component when condition has timeframe step', async () => {
      mockGetConditionTemplate.mockImplementationOnce(() => {
        const tpl = JSON.parse(JSON.stringify(mockConditionTemplate5));
        tpl.condition_template_version.steps[0].show = [
          'within_the_last',
          'within_the_next',
          'all_time',
        ];
        return Promise.resolve(tpl);
      });

      const valueWithTimeframeCondition =
        UiaSegmentsMock.createRuleWithCondition('condition-5', [
          {
            type: 'timeframe',
            step: 1,
            external_id: 'last_name_timeframe',
            selected_timeframe: 'within_the_last',
            selected_value: [30],
          },
        ]);

      const { container } = renderComponent({
        modelValue: valueWithTimeframeCondition,
      });

      await waitFor(() => {
        expect(mockGetConditionTemplate).toHaveBeenCalledWith({
          templateUuid: 'template-5',
          versionUuid: 'version-5',
        });
      });

      await waitFor(() => {
        const timeframeContainer = container.querySelector(
          '.timeframe-field-container'
        );
        expect(timeframeContainer).toBeInTheDocument();
      });

      const fieldLabels = container.querySelectorAll('.uia-field-label');
      expect(fieldLabels).toHaveLength(1);
      expect(fieldLabels[0]).toHaveTextContent('Last name updated within');
    });
  });

  describe('MultiselectField Integration', () => {
    it('should render MultiselectField component when condition has multiselect step', async () => {
      const valueWithMultiselectCondition =
        UiaSegmentsMock.createRuleWithCondition('condition-4', [
          {
            type: 'multiselect',
            step: 1,
            external_id: 'first_name_field',
            selected_option: 'include',
            selected_value: [{ name: 'Option 1', id: 1 }],
          },
        ]);

      const { container } = renderComponent({
        modelValue: valueWithMultiselectCondition,
      });

      // Wait for condition template to load
      await waitFor(() => {
        expect(mockGetConditionTemplate).toHaveBeenCalledWith({
          templateUuid: 'template-4',
          versionUuid: 'version-4',
        });
      });

      // Wait for the multiselect field to render
      await waitFor(() => {
        const multiselectContainer = container.querySelector(
          '.multiselect-field-container'
        );
        expect(multiselectContainer).toBeInTheDocument();
      });

      // Verify that fetchMultiselectOptions was called
      await waitFor(() => {
        expect(mockFetchMultiselectOptions).toHaveBeenCalled();
      });
    });
  });
});
