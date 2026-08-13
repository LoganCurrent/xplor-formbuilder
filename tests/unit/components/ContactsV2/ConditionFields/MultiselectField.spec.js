import { render, fireEvent, waitFor } from '@testing-library/vue';
import MultiselectField from '@/components/ContactsV2/ConditionFields/MultiselectField.vue';
import { fetchMultiselectOptions } from '@/api/uia-segments.api';
import { createDefaultMocks } from 'tests/test-helpers';

// Mock the API function
jest.mock('@/api/uia-segments.api', () => ({
  fetchMultiselectOptions: jest.fn(),
}));

describe('MultiselectField.vue', () => {
  const createMockSchema = (overrides = {}) => ({
    name: 'Test Multiselect Field',
    step: 1,
    type: 'multiselect',
    external_id: 'test_field_id',
    api_url: 'https://test-api.com/options',
    default: {
      option: 'include',
      value: [{ name: 'Default Option', id: 1 }],
    },
    ...overrides,
  });

  const createMockValue = (overrides = {}) => ({
    type: 'multiselect',
    step: 1,
    external_id: 'test_field_id',
    selected_option: 'any',
    selected_value: [],
    ...overrides,
  });

  const mockOptions = [
    { name: 'Option 1', id: 1 },
    { name: 'Option 2', id: 2 },
    { name: 'Option 3', id: 3 },
  ];

  const defaultProps = {
    modelValue: createMockValue(),
    schema: createMockSchema(),
    templateUuid: 'test-template-uuid',
  };

  beforeEach(() => {
    fetchMultiselectOptions.mockResolvedValue(mockOptions);
  });

  afterEach(() => {
    jest.clearAllMocks();
    jest.useRealTimers();
  });

  const renderComponent = (options = {}) => {
    return render(MultiselectField, {
      ...createDefaultMocks(),
      ...options,
    });
  };

  describe('Basic Rendering', () => {
    it('renders without crashing with required props', async () => {
      const { container } = renderComponent({
        props: defaultProps,
      });

      expect(container).toBeInTheDocument();

      // Should render the main container
      const containerElement = container.querySelector(
        '.multiselect-field-container'
      );
      expect(containerElement).toBeInTheDocument();

      // Should render inclusion options select
      const inclusionSelect = container.querySelector(
        '.inclusion-options-select'
      );
      expect(inclusionSelect).toBeInTheDocument();
    });

    it('calls fetchMultiselectOptions on mount', async () => {
      renderComponent({
        props: defaultProps,
      });

      await waitFor(() => {
        expect(fetchMultiselectOptions).toHaveBeenCalledWith(
          defaultProps.schema,
          defaultProps.templateUuid
        );
      });
    });
  });

  describe('Has Dropdown Visibility', () => {
    it('renders the "Has/does not have" dropdown when schema.show contains values other than just include/exclude', async () => {
      const props = {
        ...defaultProps,
        schema: createMockSchema({ show: ['any', 'include', 'exclude'] }),
      };

      const { container } = renderComponent({
        props,
      });

      await waitFor(() => {
        const hasDropdown = container.querySelector('.has-options-select');
        expect(hasDropdown).toBeInTheDocument();
      });
    });

    it('does not render the "Has/does not have" dropdown when schema.show contains only include and exclude', async () => {
      const props = {
        ...defaultProps,
        schema: createMockSchema({ show: ['include', 'exclude'] }),
      };

      const { container } = renderComponent({
        props,
      });

      await waitFor(() => {
        const hasDropdown = container.querySelector('.has-options-select');
        expect(hasDropdown).not.toBeInTheDocument();
      });
    });

    it('does not render the "Has/does not have" dropdown when schema.show is not provided', async () => {
      const { container } = renderComponent({
        props: defaultProps,
      });

      await waitFor(() => {
        const hasDropdown = container.querySelector('.has-options-select');
        expect(hasDropdown).not.toBeInTheDocument();
      });
    });
  });

  describe('Inclusion Options Filtering', () => {
    it('shows all inclusion options when schema.show is not present', async () => {
      const { container } = renderComponent({
        props: defaultProps,
      });

      await waitFor(() => {
        const selectElement = container.querySelector(
          'xpl-select.inclusion-options-select'
        );
        expect(selectElement).toBeInTheDocument();
        const choices = selectElement.choices;
        expect(choices).toHaveLength(3);
        expect(choices).toEqual(
          expect.arrayContaining([
            { label: 'any', value: 'any', originalValue: 'any' },
            {
              label: 'any of the following',
              value: 'include',
              originalValue: 'include',
            },
            {
              label: 'any except the following',
              value: 'exclude',
              originalValue: 'exclude',
            },
          ])
        );
      });
    });

    it('filters inclusion options when schema.show is provided', async () => {
      const props = {
        ...defaultProps,
        schema: createMockSchema({ show: ['any', 'include'] }),
      };

      const { container } = renderComponent({
        props,
      });

      await waitFor(() => {
        const selectElement = container.querySelector(
          'xpl-select.inclusion-options-select'
        );
        expect(selectElement).toBeInTheDocument();
        const choices = selectElement.choices;
        expect(choices).toHaveLength(2);
        expect(choices).toEqual(
          expect.arrayContaining([
            { label: 'any', value: 'any', originalValue: 'any' },
            {
              label: 'any of the following',
              value: 'include',
              originalValue: 'include',
            },
          ])
        );
        expect(choices).not.toContainEqual({
          label: 'any except the following',
          value: 'exclude',
          originalValue: 'exclude',
        });
      });
    });

    it('shows only single option when schema.show contains one value', async () => {
      const props = {
        ...defaultProps,
        schema: createMockSchema({ show: ['include'] }),
      };

      const { container } = renderComponent({
        props,
      });

      await waitFor(() => {
        const selectElement = container.querySelector(
          'xpl-select.inclusion-options-select'
        );
        expect(selectElement).toBeInTheDocument();
        const choices = selectElement.choices;
        expect(choices).toHaveLength(1);
        expect(choices).toEqual([
          {
            label: 'any of the following',
            value: 'include',
            originalValue: 'include',
          },
        ]);
      });
    });
  });

  describe('Multiselect Field Visibility', () => {
    it('hides multiselect field when selected_option is "any"', async () => {
      const props = {
        ...defaultProps,
        modelValue: createMockValue({ selected_option: 'any' }),
      };

      const { container } = renderComponent({
        props,
      });

      await waitFor(() => {
        const multiselectField = container.querySelector('.multiselect-field');
        expect(multiselectField).toHaveClass('hide');
      });
    });

    it('shows multiselect field when selected_option is "include"', async () => {
      const props = {
        ...defaultProps,
        modelValue: createMockValue({ selected_option: 'include' }),
      };

      const { container } = renderComponent({
        props,
      });

      await waitFor(() => {
        const multiselectField = container.querySelector('.multiselect-field');
        expect(multiselectField).toBeInTheDocument();
      });
    });

    it('shows multiselect field when selected_option is "exclude"', async () => {
      const props = {
        ...defaultProps,
        modelValue: createMockValue({ selected_option: 'exclude' }),
      };

      const { container } = renderComponent({
        props,
      });

      await waitFor(() => {
        const multiselectField = container.querySelector('.multiselect-field');
        expect(multiselectField).toBeInTheDocument();
      });
    });
  });

  describe('Loading States', () => {
    it('shows loader when options are loading', async () => {
      // Mock a delayed response
      fetchMultiselectOptions.mockImplementation(
        () =>
          new Promise((resolve) => setTimeout(() => resolve(mockOptions), 100))
      );

      const { container } = renderComponent({
        props: {
          ...defaultProps,
          modelValue: createMockValue({ selected_option: 'include' }),
        },
      });

      // Initially should show loader
      await waitFor(() => {
        const loader = container.querySelector('.options-loader');
        expect(loader).toBeInTheDocument();
      });

      // After API resolves, loader should be hidden
      await waitFor(
        () => {
          const loader = container.querySelector('.options-loader');
          expect(loader).not.toBeInTheDocument();
        },
        { timeout: 200 }
      );
    });
  });

  describe('Event Handling and Value Updates', () => {
    it('emits input event when inclusion option changes', async () => {
      const inputSpy = jest.fn();

      const { container } = renderComponent({
        props: defaultProps,
        attrs: {
          onInput: inputSpy,
        },
      });

      await waitFor(() => {
        const inclusionSelect = container.querySelector(
          '.inclusion-options-select'
        );
        expect(inclusionSelect).toBeInTheDocument();
      });

      // Simulate changing inclusion option by triggering the change event
      const inclusionSelect = container.querySelector(
        '.inclusion-options-select'
      );
      const changeEvent = new CustomEvent('changeEvent', {
        detail: 'include',
      });

      fireEvent(inclusionSelect, changeEvent);

      await waitFor(() => {
        expect(inputSpy).toHaveBeenCalledWith({
          ...defaultProps.modelValue,
          selected_option: 'include',
          selected_value: defaultProps.modelValue.selected_value,
        });
      });
    });

    it('clears selected_value when changing to "any" option', async () => {
      const inputSpy = jest.fn();
      const props = {
        ...defaultProps,
        modelValue: createMockValue({
          selected_option: 'include',
          selected_value: [{ name: 'Option 1', id: 1 }],
        }),
      };

      const { container } = renderComponent({
        props,
        attrs: {
          onInput: inputSpy,
        },
      });

      await waitFor(() => {
        const inclusionSelect = container.querySelector(
          '.inclusion-options-select'
        );
        expect(inclusionSelect).toBeInTheDocument();
      });

      // Simulate changing to "any" option
      const inclusionSelect = container.querySelector(
        '.inclusion-options-select'
      );
      const changeEvent = new CustomEvent('changeEvent', {
        detail: 'any',
      });

      fireEvent(inclusionSelect, changeEvent);

      await waitFor(() => {
        expect(inputSpy).toHaveBeenCalledWith({
          ...props.modelValue,
          selected_option: 'any',
          selected_value: [],
        });
      });
    });

    it('emits input event when multiselect values change', async () => {
      const inputSpy = jest.fn();

      const { container } = renderComponent({
        props: {
          ...defaultProps,
          modelValue: createMockValue({ selected_option: 'include' }),
        },
        attrs: {
          onInput: inputSpy,
        },
      });

      await waitFor(() => {
        const loader = container.querySelector('.options-loader');
        expect(loader).not.toBeInTheDocument();

        const multiselectComponent = container.querySelector(
          '.multiselect-field xpl-select'
        );
        expect(multiselectComponent).toBeInTheDocument();
      });

      const multiselectComponent = container.querySelector(
        '.multiselect-field xpl-select'
      );
      const changeEvent = new CustomEvent('changeEvent', {
        detail: ['1', '2'],
      });

      fireEvent(multiselectComponent, changeEvent);

      await waitFor(() => {
        expect(inputSpy).toHaveBeenCalledWith({
          ...createMockValue({ selected_option: 'include' }),
          selected_option: 'include',
          selected_value: [
            { name: 'Option 1', id: 1 },
            { name: 'Option 2', id: 2 },
          ],
        });
      });
    });

    it('automatically selects the single option when only one option is returned and selected_option is not "any"', async () => {
      const inputSpy = jest.fn();
      const singleOption = [{ name: 'Single Option', id: 1 }];
      fetchMultiselectOptions.mockResolvedValue(singleOption);

      const props = {
        ...defaultProps,
        schema: createMockSchema({ show: ['exclude', 'include'] }),
        modelValue: createMockValue({ selected_option: 'include' }),
      };

      renderComponent({
        props,
        attrs: {
          onInput: inputSpy,
        },
      });

      await waitFor(() => {
        expect(inputSpy).toHaveBeenCalledWith({
          ...props.modelValue,
          selected_value: singleOption,
        });
      });
    });

    it('does not automatically select the single option when selected_option is "any"', async () => {
      const inputSpy = jest.fn();
      const singleOption = [{ name: 'Single Option', id: 1 }];
      fetchMultiselectOptions.mockResolvedValue(singleOption);

      const props = {
        ...defaultProps,
        schema: createMockSchema({ show: ['any'] }),
      };

      renderComponent({
        props,
        attrs: {
          onInput: inputSpy,
        },
      });

      await waitFor(() => {
        expect(fetchMultiselectOptions).toHaveBeenCalled();
      });

      // Wait a bit to ensure no auto-selection happens
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Should not have been called with the single option selected
      expect(inputSpy).not.toHaveBeenCalledWith(
        expect.objectContaining({
          selected_value: singleOption,
        })
      );
    });
  });

  describe('Id-based selection keys', () => {
    it('matches selections by id (not name)', async () => {
      const inputSpy = jest.fn();

      const { container } = renderComponent({
        props: {
          ...defaultProps,
          modelValue: createMockValue({ selected_option: 'include' }),
        },
        attrs: {
          onInput: inputSpy,
        },
      });

      await waitFor(() => {
        const loader = container.querySelector('.options-loader');
        expect(loader).not.toBeInTheDocument();

        const multiselectComponent = container.querySelector(
          '.multiselect-field xpl-select'
        );
        expect(multiselectComponent).toBeInTheDocument();
      });

      const multiselectComponent = container.querySelector(
        '.multiselect-field xpl-select'
      );
      // The select emits option ids (stringified), not names.
      const changeEvent = new CustomEvent('changeEvent', {
        detail: ['1', '2'],
      });

      fireEvent(multiselectComponent, changeEvent);

      await waitFor(() => {
        expect(inputSpy).toHaveBeenCalledWith({
          ...createMockValue({ selected_option: 'include' }),
          selected_option: 'include',
          selected_value: [
            { name: 'Option 1', id: 1 },
            { name: 'Option 2', id: 2 },
          ],
        });
      });
    });

    it('keys the select choices on id (label stays the name)', async () => {
      const { container } = renderComponent({
        props: {
          ...defaultProps,
          modelValue: createMockValue({ selected_option: 'include' }),
        },
      });

      let multiselectComponent;
      await waitFor(() => {
        const loader = container.querySelector('.options-loader');
        expect(loader).not.toBeInTheDocument();

        multiselectComponent = container.querySelector(
          '.multiselect-field xpl-select'
        );
        expect(multiselectComponent.choices).toHaveLength(mockOptions.length);
      });

      expect(multiselectComponent.choices).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ label: 'Option 1', value: '1' }),
          expect.objectContaining({ label: 'Option 2', value: '2' }),
          expect.objectContaining({ label: 'Option 3', value: '3' }),
        ])
      );
    });
  });

  describe('Default reconciliation on mount', () => {
    it('resolves seeded string-name defaults into full option objects', async () => {
      // generateConditionStep seeds selected_value with the raw schema
      // default, which is often an array of names (strings).
      const inputSpy = jest.fn();
      const props = {
        ...defaultProps,
        modelValue: createMockValue({
          selected_option: 'include',
          selected_value: ['Option 1', 'Option 2'],
        }),
      };

      renderComponent({ props, attrs: { onInput: inputSpy } });

      await waitFor(() => {
        expect(inputSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            selected_option: 'include',
            selected_value: [
              { name: 'Option 1', id: 1 },
              { name: 'Option 2', id: 2 },
            ],
          })
        );
      });
    });

    it('resolves partial object defaults (matching by id) into full options', async () => {
      const inputSpy = jest.fn();
      const props = {
        ...defaultProps,
        modelValue: createMockValue({
          selected_option: 'include',
          selected_value: [{ name: 'stale name', id: 3 }],
        }),
      };

      renderComponent({ props, attrs: { onInput: inputSpy } });

      await waitFor(() => {
        expect(inputSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            selected_value: [{ name: 'Option 3', id: 3 }],
          })
        );
      });
    });

    it('falls back to schema.default when selected_value is empty', async () => {
      const inputSpy = jest.fn();
      const props = {
        ...defaultProps,
        schema: createMockSchema({
          show: ['include', 'exclude'],
          default: { option: 'include', value: ['Option 2'] },
        }),
        modelValue: createMockValue({
          selected_option: 'include',
          selected_value: [],
        }),
      };

      renderComponent({ props, attrs: { onInput: inputSpy } });

      await waitFor(() => {
        expect(inputSpy).toHaveBeenCalledWith(
          expect.objectContaining({
            selected_value: [{ name: 'Option 2', id: 2 }],
          })
        );
      });
    });

    it('does not re-emit when selected_value already holds full option objects', async () => {
      const inputSpy = jest.fn();
      const props = {
        ...defaultProps,
        modelValue: createMockValue({
          selected_option: 'include',
          selected_value: [{ name: 'Option 1', id: 1 }],
        }),
      };

      const { container } = renderComponent({
        props,
        attrs: { onInput: inputSpy },
      });

      await waitFor(() => {
        const loader = container.querySelector('.options-loader');
        expect(loader).not.toBeInTheDocument();
      });

      expect(inputSpy).not.toHaveBeenCalled();
    });
  });

  describe('Empty options', () => {
    it('shows "No options available" when the API returns no choices', async () => {
      fetchMultiselectOptions.mockResolvedValue([]);
      const props = {
        ...defaultProps,
        modelValue: createMockValue({
          selected_option: 'include',
          selected_value: [],
        }),
      };

      const { findByTestId, container } = renderComponent({ props });

      expect(await findByTestId('no-options-available')).toHaveTextContent(
        'No options available'
      );
      expect(
        container.querySelector('.multiselect-field xpl-select')
      ).not.toBeInTheDocument();
    });

    it('does not show the empty message while options are still loading', async () => {
      let resolveOptions;
      fetchMultiselectOptions.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveOptions = resolve;
          })
      );
      const props = {
        ...defaultProps,
        modelValue: createMockValue({
          selected_option: 'include',
          selected_value: [],
        }),
      };

      const { queryByTestId, findByTestId, container } = renderComponent({
        props,
      });

      expect(queryByTestId('no-options-available')).not.toBeInTheDocument();
      expect(container.querySelector('.options-loader')).toBeInTheDocument();

      resolveOptions([]);
      expect(await findByTestId('no-options-available')).toHaveTextContent(
        'No options available'
      );
    });

    it('shows the empty message when the options fetch fails', async () => {
      fetchMultiselectOptions.mockRejectedValue(new Error('network'));
      const inputSpy = jest.fn();
      const props = {
        ...defaultProps,
        modelValue: createMockValue({
          selected_option: 'include',
          selected_value: [{ name: 'Option 1', id: 1 }],
        }),
      };

      const { findByTestId } = renderComponent({
        props,
        attrs: { onInput: inputSpy },
      });

      expect(await findByTestId('no-options-available')).toHaveTextContent(
        'No options available'
      );
      // Transient fetch failures must not wipe persisted selections.
      expect(inputSpy).not.toHaveBeenCalled();
    });

    it('shows the empty message and clears seeded selections when options are empty', async () => {
      fetchMultiselectOptions.mockResolvedValue([]);
      const inputSpy = jest.fn();
      const props = {
        ...defaultProps,
        modelValue: createMockValue({
          selected_option: 'include',
          selected_value: [{ name: 'Option 1', id: 1 }],
        }),
      };

      const { findByTestId } = renderComponent({
        props,
        attrs: { onInput: inputSpy },
      });

      expect(await findByTestId('no-options-available')).toHaveTextContent(
        'No options available'
      );
      await waitFor(() => {
        expect(inputSpy).toHaveBeenCalledWith(
          expect.objectContaining({ selected_value: [] })
        );
      });
    });
    it('shows the empty message when options lack usable names', async () => {
      fetchMultiselectOptions.mockResolvedValue([
        { id: 1 },
        { id: 2, name: '' },
        { id: 3, label: '   ' },
      ]);
      const props = {
        ...defaultProps,
        modelValue: createMockValue({
          selected_option: 'include',
          selected_value: [],
        }),
      };

      const { findByTestId } = renderComponent({ props });

      expect(await findByTestId('no-options-available')).toHaveTextContent(
        'No options available'
      );
    });

    it('shows the empty message when options are nested under data', async () => {
      fetchMultiselectOptions.mockResolvedValue({ data: [] });
      const props = {
        ...defaultProps,
        modelValue: createMockValue({
          selected_option: 'include',
          selected_value: [],
        }),
      };

      const { findByTestId } = renderComponent({ props });

      expect(await findByTestId('no-options-available')).toHaveTextContent(
        'No options available'
      );
    });

    it('applies options that arrive after the soft timeout', async () => {
      jest.useFakeTimers();
      let resolveOptions;
      fetchMultiselectOptions.mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveOptions = resolve;
          })
      );
      const props = {
        ...defaultProps,
        modelValue: createMockValue({
          selected_option: 'include',
          selected_value: [],
        }),
      };

      const { findByTestId, queryByTestId, container } = renderComponent({
        props,
      });

      await jest.advanceTimersByTimeAsync(15000);

      expect(await findByTestId('no-options-available')).toHaveTextContent(
        'No options available'
      );

      resolveOptions(mockOptions);
      await waitFor(() => {
        expect(queryByTestId('no-options-available')).not.toBeInTheDocument();
        expect(
          container.querySelector('.multiselect-field xpl-select')
        ).toBeInTheDocument();
      });
    });
  });
});
