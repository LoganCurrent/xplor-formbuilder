import { render, screen, fireEvent, waitFor } from '@testing-library/vue';
import { createDefaultMocks } from 'tests/test-helpers';
import OptInField from '@/components/Forms/Form/Fields/OptInField.vue';
import EventBus from '@/event-bus';

jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

describe('OptInField.vue', () => {
  const defaultField = {
    order: 1001,
    id: 'opt_in_sms',
    label: 'Text Marketing Consent Checkbox',
    group: 'optin',
    include: true, // Set to true so input is enabled
    type: 'checkbox',
    required: false,
    options: [
      {
        label: 'caits custom fields sms',
      },
    ],
    index: 19,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the toggle switch', async () => {
    render(OptInField, {
      props: {
        field: defaultField,
        disabled: false,
      },
      ...createDefaultMocks(),
    });

    expect(await screen.findByText('Include')).toBeInTheDocument();
  });

  it('calls save() and emits event when consent text is changed', async () => {
    const { container } = render(OptInField, {
      props: {
        field: defaultField,
        disabled: false,
      },
      ...createDefaultMocks(),
    });

    await waitFor(() => {
      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toBeInTheDocument();

      const input = xplInput.querySelector('input');
      expect(input).toBeInTheDocument();
      expect(input.value).toBe('caits custom fields sms');
    });

    const xplInput = container.querySelector('xpl-input');
    const input = xplInput.querySelector('input');
    const newValue = 'Updated consent text';

    await fireEvent.update(input, newValue);
    await fireEvent.change(input);

    expect(EventBus.$emit).toHaveBeenCalledWith(
      `forms.update.${defaultField.id}`,
      defaultField.index,
      newValue
    );
  });

  it('does not emit event when consent text is unchanged', async () => {
    const { container } = render(OptInField, {
      props: {
        field: defaultField,
        disabled: false,
      },
      ...createDefaultMocks(),
    });

    await waitFor(() => {
      const xplInput = container.querySelector('xpl-input');
      expect(xplInput).toBeInTheDocument();

      const input = xplInput.querySelector('input');
      expect(input).toBeInTheDocument();
    });

    const xplInput = container.querySelector('xpl-input');
    const input = xplInput.querySelector('input');

    await fireEvent.change(input);

    expect(EventBus.$emit).not.toHaveBeenCalledWith(
      `forms.update.${defaultField.id}`,
      expect.anything(),
      expect.anything()
    );
  });
});
