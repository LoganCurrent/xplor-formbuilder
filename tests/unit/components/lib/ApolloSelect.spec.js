import ApolloSelect from '@/components/lib/ApolloSelect.vue';
import { fireEvent, render, screen, waitFor } from '@testing-library/vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('ApolloSelect.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
  });

  beforeAll(() => {
    HTMLCanvasElement.prototype.getContext = jest.fn(() => ({
      font: '',
      measureText: () => ({ width: 100 }), // return a fake width
    }));
  });

  const renderComponent = (props = {}) => {
    return render(ApolloSelect, {
      ...mocksOpts,
      props,
    });
  };

  it('renders initial value', async () => {
    renderComponent({
      modelValue: 'choice2',
      mode: 'single',
      name: 'apollo-select',
      choices: [
        {
          label: 'Choice 1',
          value: 'choice1',
        },
        {
          label: 'Choice 2',
          value: 'choice2',
        },
      ],
    });

    // After Apollo update, selected value is displayed (options are in dropdown)
    const selectedOption = await screen.findAllByText('Choice 2');
    expect(selectedOption.length).toBeGreaterThanOrEqual(1);
  });

  it('renders initial value in multi select mode', async () => {
    renderComponent({
      choices: [
        {
          label: 'Choice 1',
          value: 'choice1',
        },
        {
          label: 'Choice 2',
          value: 'choice2',
        },
        {
          label: 'Choice 3',
          value: 'choice3',
        },
      ],
      modelValue: ['choice1', 'choice2'],
      mode: 'multi',
      label: 'Select Choice',
    });

    const label = await screen.findByText('Select Choice');
    expect(label).toBeInTheDocument();

    await waitFor(() => {
      const root = label.closest('.xpl-select');
      const hidden = root.querySelector('input[type="hidden"]');
      expect(hidden).toBeInTheDocument();
      // Pipe-delimited value reflects both selections (stable contract for ApolloSelect)
      const values = hidden.value.split('|').sort();
      expect(values).toEqual(['choice1', 'choice2']);
      // xpl-select multi: one xpl-tag host + inner button both use .xpl-tag; count container chips only
      expect(root.querySelectorAll('xpl-tag.xpl-tag-container')).toHaveLength(
        1
      );
    });

    expect(screen.getByText('+ 1 more')).toBeInTheDocument();
  });

  it('renders loading state', async () => {
    renderComponent({
      loading: true,
      choices: [
        {
          label: 'Choice 1',
          value: 'choice1',
        },
      ],
      modelValue: 'choice1',
      mode: 'single',
      label: 'Select Choice',
    });

    const placeholder = await screen.findByPlaceholderText('Loading...');
    expect(placeholder).toBeInTheDocument();
    expect(placeholder).toBeDisabled();
  });

  it('renders the xpl-select component', async () => {
    renderComponent({
      choices: [
        {
          label: 'Choice 1',
          value: 'choice1',
        },
      ],
      modelValue: 'choice1',
      mode: 'single',
      label: 'Select Choice',
    });

    await waitFor(() => {
      const select = document.querySelector('.xpl-select');
      expect(select).toBeInTheDocument();
    });
  });

  [
    {
      type: 'string',
      choices: [
        {
          label: 'Choice 1',
          value: 'choice1',
        },
        {
          label: 'Choice 2',
          value: 'choice2',
        },
      ],
      normalizedChoices: [
        {
          label: 'Choice 1',
          value: 'choice1',
          originalValue: 'choice1',
        },
        {
          label: 'Choice 2',
          value: 'choice2',
          originalValue: 'choice2',
        },
      ],
      normalizedValue: 'choice2',
      expectedValue: 'choice2',
    },
    {
      type: 'number',
      choices: [
        {
          label: 'Choice 1',
          value: 1,
        },
        {
          label: 'Choice 2',
          value: 2,
        },
      ],
      normalizedChoices: [
        {
          label: 'Choice 1',
          value: '1',
          originalValue: 1,
        },
        {
          label: 'Choice 2',
          value: '2',
          originalValue: 2,
        },
      ],
      normalizedValue: '2',
      expectedValue: 2,
    },
    {
      type: 'boolean',
      choices: [
        {
          label: 'Choice 1',
          value: true,
        },
        {
          label: 'Choice 2',
          value: false,
        },
      ],
      normalizedChoices: [
        {
          label: 'Choice 1',
          value: 'true',
          originalValue: true,
        },
        {
          label: 'Choice 2',
          value: 'false',
          originalValue: false,
        },
      ],
      normalizedValue: 'false',
      expectedValue: false,
    },
    {
      type: 'object',
      choices: [
        {
          label: 'Choice 1',
          value: { uuid: '123' },
        },
        {
          label: 'Choice 2',
          value: { uuid: '456' },
        },
      ],
      normalizedChoices: [
        {
          label: 'Choice 1',
          value: '123',
          originalValue: { uuid: '123' },
        },
        {
          label: 'Choice 2',
          value: '456',
          originalValue: { uuid: '456' },
        },
      ],
      normalizedValue: '456',
      expectedValue: { uuid: '456' },
    },
  ].forEach(
    ({ type, choices, expectedValue, normalizedChoices, normalizedValue }) => {
      it(`sends the correct change event value for choices of type ${type}`, async () => {
        const { emitted } = renderComponent({
          choices,
          valueKey: 'uuid',
        });

        await waitFor(() => {
          const select = document.querySelector('.xpl-select');
          expect(select).toBeInTheDocument();
        });

        const select = document.querySelector('.xpl-select');
        const changeEvent = new CustomEvent('changeEvent', {
          detail: normalizedValue,
        });

        fireEvent(select, changeEvent);

        expect(emitted().change).toBeTruthy();
        expect(emitted().change[0][0]).toEqual(expectedValue);
      });

      it('passes normalized choices and normalized value to xpl-select component', async () => {
        renderComponent({
          choices,
          valueKey: 'uuid',
          modelValue: expectedValue,
        });

        await waitFor(() => {
          const select = document.querySelector('.xpl-select');
          expect(select).toBeInTheDocument();

          expect(select.choices).toEqual(normalizedChoices);
          expect(select.selectedValues).toEqual(normalizedValue);
        });
      });
    }
  );

  it('renders group names correctly', async () => {
    renderComponent({
      choices: [
        {
          groupName: 'Group 1',
          options: [
            {
              label: 'Option 1',
              value: 'option1',
            },
            {
              label: 'Option 2',
              value: 'option2',
            },
          ],
        },
        {
          groupName: 'Group 2',
          options: [
            {
              label: 'Option 3',
              value: 'option3',
            },
            {
              label: 'Option 4',
              value: 'option4',
            },
          ],
        },
      ],
    });

    await waitFor(() => {
      const select = document.querySelector('.xpl-select');
      expect(select).toBeInTheDocument();
    });

    expect(await screen.findByText('Group 1')).toBeInTheDocument();
    expect(await screen.findByText('Group 2')).toBeInTheDocument();
    expect(await screen.findByText('Option 1')).toBeInTheDocument();
    expect(await screen.findByText('Option 2')).toBeInTheDocument();
    expect(await screen.findByText('Option 3')).toBeInTheDocument();
    expect(await screen.findByText('Option 4')).toBeInTheDocument();
  });
});
