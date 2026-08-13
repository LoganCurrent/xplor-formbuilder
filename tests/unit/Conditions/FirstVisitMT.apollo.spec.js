import { render, fireEvent, screen, waitFor } from '@testing-library/vue';
import FirstVisitMT from '@/components/Contacts/ContactLists/Conditions/MarianaTek/FirstVisitMT.vue';
import { createDefaultMocks } from 'tests/test-helpers';

describe('FirstVisitMT.vue', () => {
  const renderComponent = () => {
    const mocksOpts = createDefaultMocks({
      featureFlags: {
        newCustomAutomationSegment: true,
      },
    });

    return render(FirstVisitMT, {
      ...mocksOpts,
    });
  };

  it('renders enabled Save Condition button when all information for specific visit types are selected', async () => {
    renderComponent();

    // Button should be disabled initially
    const saveButton = await screen.findByTestId('sidebar-footer-save-button');
    expect(saveButton).toBeDisabled();

    // Button should still be disabled (need to select time option)
    const relativeRadio = await screen.findByLabelText('Relative to today');
    expect(relativeRadio).toBeInTheDocument();
    fireEvent.click(relativeRadio);

    expect(saveButton).toBeDisabled();

    // TimeFrameField: Select "Within the last"
    await screen.findByText('IN THE PAST');
    const withinLastRadio = await screen.findByLabelText('Within the last');
    expect(withinLastRadio).toBeInTheDocument();
    fireEvent.click(withinLastRadio);

    // Button should be enabled now (All visits + timeframe selected)
    await waitFor(() => {
      expect(saveButton).not.toBeDisabled();
    });
  });
});
