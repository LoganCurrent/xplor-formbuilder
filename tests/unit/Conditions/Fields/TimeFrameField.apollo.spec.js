import { render, waitFor, fireEvent, screen } from '@testing-library/vue';
import TimeFrameField from '@/components/Contacts/ContactLists/Conditions/Fields/TimeFrameField';
import { createDefaultMocks } from 'tests/test-helpers';
import flushPromises from 'flush-promises';

describe('TimeFrameField.vue', () => {
  const renderComponent = ({ featureFlags } = {}) => {
    return render(TimeFrameField, {
      props: {
        fieldIndex: '1',
        title: 'When Was Their Last Visit Or Interaction?',
        fieldStep: '2',
        id: 22,
        futureLabel: 'days',
        pastLabel: 'days ago',
        goalList: false,
      },
      ...createDefaultMocks({ featureFlags }),
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders properly and emits the correct events when selecting a date range', async () => {
    const { container, emitted } = renderComponent();

    const dateNow = new Date();
    const startDate = new Date(dateNow.getFullYear(), dateNow.getMonth(), 1);
    const endDate = new Date(dateNow.getFullYear(), dateNow.getMonth(), 2);
    const startDateISO = startDate.toISOString().split('T')[0];
    const endDateISO = endDate.toISOString().split('T')[0];

    const option = await screen.findByLabelText('Static time frame');
    expect(option).toBeInTheDocument();
    fireEvent.click(option);

    const dateOption = await screen.findByLabelText('Between');
    expect(dateOption).toBeInTheDocument();
    fireEvent.click(dateOption);

    await waitFor(() => {
      const component = container.querySelector('.xpl-input-date');
      expect(component).toBeInTheDocument();
    });

    const xplInput = container.querySelector('xpl-input');
    expect(xplInput).toBeInTheDocument();

    const rangeSelectedEvent = new CustomEvent('rangeSelected', {
      detail: { from: startDateISO, to: endDateISO },
    });
    xplInput.dispatchEvent(rangeSelectedEvent);
    await flushPromises();

    const valueChangeEvent = new CustomEvent('valueChange', {
      detail: `${startDateISO} to ${endDateISO}`,
    });
    xplInput.dispatchEvent(valueChangeEvent);
    await flushPromises();

    expect(emitted()['update:selectedOption']).toBeTruthy();
    expect(emitted()['update:selectedOption'][0][0]).toEqual('between');

    await waitFor(() => {
      const updateValueOneEvents = emitted()['update:valueOne'];

      // Find the emission with the complete date range array
      const rangeEmission = updateValueOneEvents.find(
        (emission) => Array.isArray(emission[0]) && emission[0].length === 2
      );

      expect(rangeEmission[0]).toEqual([startDateISO, endDateISO]);
    });
  });
});
