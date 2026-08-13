import { render, fireEvent, screen, waitFor } from '@testing-library/vue';
import FutureReservationMT from '@/components/Contacts/ContactLists/Conditions/MarianaTek/FutureReservationMT.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('FutureReservationMT.vue', () => {
  const renderComponent = () => {
    return render(FutureReservationMT, {
      ...createDefaultMocks({
        featureFlags: {
          newCustomAutomationSegment: true,
        },
      }),
    });
  };

  it('renders enabled Save Condition button when all information for specific visits are selected', async () => {
    renderComponent();

    // Button should be disabled initially
    const saveButton = await screen.findByTestId('sidebar-footer-save-button');
    expect(saveButton).toBeDisabled();

    const allVisitsRadio = await screen.findByLabelText('All visits');
    expect(allVisitsRadio).toBeInTheDocument();
    fireEvent.click(allVisitsRadio);

    // TimeFrameField: Select "Relative to today"
    const relativeRadio = await screen.findByLabelText('Relative to today');
    expect(relativeRadio).toBeInTheDocument();
    fireEvent.click(relativeRadio);

    // Button should still be disabled (need to select time option)
    expect(saveButton).toBeDisabled();

    // TimeFrameField: Select "Within the next"
    const withinNextRadio = await screen.findByLabelText('Within the next');
    expect(withinNextRadio).toBeInTheDocument();
    fireEvent.click(withinNextRadio);

    // Button should be enabled now (All visits + timeframe selected)
    await waitFor(() => {
      expect(saveButton).not.toBeDisabled();
    });
  });
});
