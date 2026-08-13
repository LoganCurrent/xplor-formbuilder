import { render, fireEvent, screen, waitFor } from '@testing-library/vue';
import MTLastVisit from '@/components/Contacts/ContactLists/Conditions/MarianaTek/MTLastVisit.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

describe('MTLastVisit.vue enabled button', () => {
  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/marianatek/memberships': {
        memberships: [{ id: '1', name: 'Membership 1' }],
      },
      'accounts/marianatek/credits': {
        credits: [{ id: 1, name: 'Credit' }],
      },
      'accounts/marianatek/linked-locations': {
        locations: [{ name: 'Yoga', id: 123 }],
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const renderComponent = () => {
    return render(MTLastVisit, {
      ...createDefaultMocks({
        state: {
          user: { current_account: { active_vendors: ['marianatek'] } },
        },
        featureFlags: { newCustomAutomationSegment: true },
      }),
      propsData: {
        condition: {
          id: 1234,
          uuid: 'last-visit-uuid',
          name: 'Last Visit',
          description: '',
          vendor: 'marianatek',
        },
        editedRule: null,
        cancelProps: { label: 'Back', onClick: jest.fn() },
      },
    });
  };

  it('Renders enabled Save Condition button only when timeframe is selected with preselected All visit types', async () => {
    renderComponent();

    // Check that All visits option is preselected (uses ApolloChoicelist via BooleanField)
    const allVisitsRadio = await screen.findByLabelText('All visit types');
    expect(allVisitsRadio).toBeChecked();

    const lastVisitOnlyRadio = await screen.findByLabelText(
      "Customer's last visit only"
    );
    expect(lastVisitOnlyRadio).toBeChecked();

    const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
    expect(saveBtn).toBeInTheDocument();
    expect(saveBtn).toBeDisabled();

    const relativeRadio = await screen.findByLabelText('Relative to today');
    expect(relativeRadio).toBeInTheDocument();
    fireEvent.click(relativeRadio);

    const exactlyRadio = await screen.findByLabelText('Exactly');
    expect(exactlyRadio).toBeInTheDocument();
    fireEvent.click(exactlyRadio);

    await waitFor(() => {
      expect(saveBtn).not.toBeDisabled();
    });

    const specificVisitRadio = await screen.findByLabelText(
      'Specific type of visits'
    );
    expect(specificVisitRadio).toBeInTheDocument();
    fireEvent.click(specificVisitRadio);

    expect(saveBtn).not.toBeDisabled();

    const lastInteractionRadio = await screen.findByLabelText(
      'Specific location(s) in my account'
    );
    expect(lastInteractionRadio).toBeInTheDocument();
    fireEvent.click(lastInteractionRadio);

    // Button should be enabled
    await waitFor(() => {
      expect(saveBtn).toBeDisabled();
    });
  });
});
