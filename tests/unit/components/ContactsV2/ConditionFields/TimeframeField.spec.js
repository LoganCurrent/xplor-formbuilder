import { render, fireEvent, waitFor } from '@testing-library/vue';
import TimeframeField from '@/components/ContactsV2/ConditionFields/TimeframeField.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('TimeframeField.vue', () => {
  const relativeShow = [
    'within_the_next',
    'within_the_last',
    'at_least_in_future',
    'at_least_in_past',
    'exactly_in_future',
    'exactly_in_past',
    'before',
    'after',
    'between',
    'specific',
    'all_time',
    'none',
  ];

  const createMockSchema = (show = relativeShow) => ({
    name: 'timeframe_field',
    step: 1,
    type: 'timeframe',
    show,
    external_id: 'timeframe_id',
    default: {
      option: 'within_the_last',
      value: [30],
    },
  });

  const createMockValue = (
    selectedTimeframe = 'within_the_last',
    selectedValue = [30]
  ) => ({
    step: 1,
    type: 'timeframe',
    external_id: 'timeframe_id',
    selected_timeframe: selectedTimeframe,
    selected_value: selectedValue,
  });

  const renderComponent = (options = {}) =>
    render(TimeframeField, {
      ...createDefaultMocks(),
      ...options,
    });

  const choiceLabelsAndValues = (choices) =>
    choices.map(({ label, value }) => ({ label, value }));

  const isoDatePattern = /^\d{4}-\d{2}-\d{2}$/;

  it('renders display choices deduplicated from schema.show', async () => {
    renderComponent({
      props: {
        schema: createMockSchema([
          'within_the_last',
          'within_the_next',
          'all_time',
        ]),
        modelValue: createMockValue(),
      },
    });

    await waitFor(() => {
      const selects = document.querySelectorAll('xpl-select');
      expect(choiceLabelsAndValues(selects[0].choices)).toEqual([
        { label: 'all time', value: 'all time' },
        { label: 'less than or equal to', value: 'less than or equal to' },
      ]);
      expect(selects[0].selectedValues).toBe('less than or equal to');
    });
  });

  it('renders relative inputs and direction select for relative operators', async () => {
    const { container } = renderComponent({
      props: {
        schema: createMockSchema(),
        modelValue: createMockValue('within_the_last', [30]),
      },
    });

    await waitFor(() => {
      expect(container.querySelectorAll('xpl-input')).toHaveLength(1);
      expect(container.querySelector('xpl-input').value).toBe('30');
    });

    const selects = document.querySelectorAll('xpl-select');
    expect(selects).toHaveLength(3);
    expect(selects[1].selectedValues).toBe('days');
    expect(choiceLabelsAndValues(selects[2].choices)).toEqual([
      { label: 'from now', value: 'from_now' },
      { label: 'ago', value: 'ago' },
    ]);
    expect(selects[2].selectedValues).toBe('ago');
  });

  it('does not render value inputs for infinite operators', async () => {
    const { container } = renderComponent({
      props: {
        schema: createMockSchema(['all_time', 'within_the_last']),
        modelValue: createMockValue('all_time', []),
      },
    });

    await waitFor(() => {
      expect(document.querySelectorAll('xpl-select')).toHaveLength(1);
      expect(container.querySelector('xpl-input')).not.toBeInTheDocument();
    });
  });

  it('renders a single datepicker for static operators', async () => {
    const { container } = renderComponent({
      props: {
        schema: createMockSchema(['before', 'within_the_last']),
        modelValue: createMockValue('before', ['2024-06-01']),
      },
    });

    await waitFor(() => {
      expect(document.querySelectorAll('xpl-select')).toHaveLength(1);
      expect(container.querySelectorAll('xpl-input')).toHaveLength(1);
      expect(container.querySelector('xpl-input').value).toBe('2024-06-01');
      expect(container.querySelector('span')).not.toBeInTheDocument();
    });
  });

  it('renders two datepickers and "and" for between', async () => {
    const { container } = renderComponent({
      props: {
        schema: createMockSchema(),
        modelValue: createMockValue('between', ['2024-01-01', '2024-12-31']),
      },
    });

    await waitFor(() => {
      const dateInputs = container.querySelectorAll('xpl-input');
      expect(dateInputs).toHaveLength(2);
      expect(dateInputs[0].value).toBe('2024-01-01');
      expect(dateInputs[1].value).toBe('2024-12-31');
      expect(container.querySelector('span').textContent).toBe('and');
    });
  });

  it('emits update:modelValue when display changes to a static operator', async () => {
    const updateSpy = jest.fn();

    renderComponent({
      props: {
        schema: createMockSchema(['within_the_last', 'before']),
        modelValue: createMockValue('within_the_last', [30]),
      },
      attrs: {
        'onUpdate:modelValue': updateSpy,
      },
    });

    await waitFor(() => {
      expect(document.querySelector('xpl-select')).toBeInTheDocument();
    });

    fireEvent(
      document.querySelector('xpl-select'),
      new CustomEvent('changeEvent', {
        detail: 'before a specific date',
      })
    );

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          selected_timeframe: 'before',
          selected_value: [expect.stringMatching(isoDatePattern)],
        })
      );
    });
  });

  it('preserves selected_value when direction changes', async () => {
    const updateSpy = jest.fn();

    renderComponent({
      props: {
        schema: createMockSchema(['within_the_last', 'within_the_next']),
        modelValue: createMockValue('within_the_last', [30]),
      },
      attrs: {
        'onUpdate:modelValue': updateSpy,
      },
    });

    await waitFor(() => {
      expect(document.querySelectorAll('xpl-select')).toHaveLength(3);
    });

    const directionSelect = document.querySelectorAll('xpl-select')[2];
    fireEvent(
      directionSelect,
      new CustomEvent('changeEvent', { detail: 'from_now' })
    );

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          selected_timeframe: 'within_the_next',
          selected_value: [30],
        })
      );
    });
  });

  it('emits update:modelValue when relative value changes', async () => {
    const updateSpy = jest.fn();

    renderComponent({
      props: {
        schema: createMockSchema(['within_the_last']),
        modelValue: createMockValue('within_the_last', [30]),
      },
      attrs: {
        'onUpdate:modelValue': updateSpy,
      },
    });

    await waitFor(() => {
      expect(document.querySelector('xpl-input')).toBeInTheDocument();
    });

    const numberInput = document.querySelector('xpl-input');
    fireEvent(
      numberInput,
      new CustomEvent('valueChange', { detail: '45', bubbles: true })
    );

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          selected_timeframe: 'within_the_last',
          selected_value: [45],
        })
      );
    });
  });

  it('emits update:modelValue when a static date changes', async () => {
    const updateSpy = jest.fn();

    renderComponent({
      props: {
        schema: createMockSchema(['before']),
        modelValue: createMockValue('before', ['2024-06-01']),
      },
      attrs: {
        'onUpdate:modelValue': updateSpy,
      },
    });

    await waitFor(() => {
      expect(document.querySelector('xpl-input')).toBeInTheDocument();
    });

    const dateInput = document.querySelector('xpl-input');
    fireEvent(
      dateInput,
      new CustomEvent('valueChange', { detail: '2025-01-15' })
    );

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          selected_timeframe: 'before',
          selected_value: ['2025-01-15'],
        })
      );
    });
  });

  it('initializes between with two dates when switching from relative', async () => {
    const updateSpy = jest.fn();

    renderComponent({
      props: {
        schema: createMockSchema(['within_the_last', 'between']),
        modelValue: createMockValue('within_the_last', [7]),
      },
      attrs: {
        'onUpdate:modelValue': updateSpy,
      },
    });

    await waitFor(() => {
      expect(document.querySelector('xpl-select')).toBeInTheDocument();
    });

    fireEvent(
      document.querySelector('xpl-select'),
      new CustomEvent('changeEvent', { detail: 'between two dates' })
    );

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          selected_timeframe: 'between',
          selected_value: [
            expect.stringMatching(isoDatePattern),
            expect.stringMatching(isoDatePattern),
          ],
        })
      );
    });
  });

  it('emits empty selected_value when switching to an infinite operator', async () => {
    const updateSpy = jest.fn();

    renderComponent({
      props: {
        schema: createMockSchema(['within_the_last', 'all_time']),
        modelValue: createMockValue('within_the_last', [30]),
      },
      attrs: {
        'onUpdate:modelValue': updateSpy,
      },
    });

    await waitFor(() => {
      expect(document.querySelector('xpl-select')).toBeInTheDocument();
    });

    fireEvent(
      document.querySelector('xpl-select'),
      new CustomEvent('changeEvent', { detail: 'all time' })
    );

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          selected_timeframe: 'all_time',
          selected_value: [],
        })
      );
    });
  });

  it('preserves preferred direction when display changes between relative options', async () => {
    const updateSpy = jest.fn();

    renderComponent({
      props: {
        schema: createMockSchema([
          'within_the_last',
          'at_least_in_past',
          'at_least_in_future',
        ]),
        modelValue: createMockValue('within_the_last', [30]),
      },
      attrs: {
        'onUpdate:modelValue': updateSpy,
      },
    });

    await waitFor(() => {
      expect(document.querySelector('xpl-select')).toBeInTheDocument();
    });

    fireEvent(
      document.querySelector('xpl-select'),
      new CustomEvent('changeEvent', {
        detail: 'greater than or equal to',
      })
    );

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          selected_timeframe: 'at_least_in_past',
          selected_value: [30],
        })
      );
    });
  });

  it('limits direction choices to directions allowed by schema.show', async () => {
    renderComponent({
      props: {
        schema: createMockSchema(['within_the_last']),
        modelValue: createMockValue('within_the_last', [30]),
      },
    });

    await waitFor(() => {
      const directionSelect = document.querySelectorAll('xpl-select')[2];
      expect(choiceLabelsAndValues(directionSelect.choices)).toEqual([
        { label: 'ago', value: 'ago' },
      ]);
    });
  });

  it('does not render direction select for static operators', async () => {
    renderComponent({
      props: {
        schema: createMockSchema(['before', 'within_the_last']),
        modelValue: createMockValue('before', ['2024-06-01']),
      },
    });

    await waitFor(() => {
      expect(document.querySelectorAll('xpl-select')).toHaveLength(1);
    });
  });

  it('trims selected_value to one date when switching from between to single static', async () => {
    const updateSpy = jest.fn();

    renderComponent({
      props: {
        schema: createMockSchema(['between', 'before']),
        modelValue: createMockValue('between', ['2024-01-01', '2024-12-31']),
      },
      attrs: {
        'onUpdate:modelValue': updateSpy,
      },
    });

    await waitFor(() => {
      expect(document.querySelector('xpl-select')).toBeInTheDocument();
    });

    fireEvent(
      document.querySelector('xpl-select'),
      new CustomEvent('changeEvent', { detail: 'before a specific date' })
    );

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          selected_timeframe: 'before',
          selected_value: ['2024-01-01'],
        })
      );
    });
  });

  it('emits update:modelValue when the second date changes in between mode', async () => {
    const updateSpy = jest.fn();

    renderComponent({
      props: {
        schema: createMockSchema(['between']),
        modelValue: createMockValue('between', ['2024-01-01', '2024-12-31']),
      },
      attrs: {
        'onUpdate:modelValue': updateSpy,
      },
    });

    await waitFor(() => {
      expect(document.querySelectorAll('xpl-input')).toHaveLength(2);
    });

    const dateInputs = document.querySelectorAll('xpl-input');
    fireEvent(
      dateInputs[1],
      new CustomEvent('valueChange', { detail: '2025-06-15' })
    );

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          selected_timeframe: 'between',
          selected_value: ['2024-01-01', '2025-06-15'],
        })
      );
    });
  });
});
