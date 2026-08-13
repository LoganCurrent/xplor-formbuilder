import { render, fireEvent, screen, waitFor } from '@testing-library/vue';
import FutureReservationMT from '@/components/Contacts/ContactLists/Conditions/MarianaTek/FutureReservationMT.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

describe('FutureReservationMT.vue enabled button', () => {
  const defaultProps = {
    condition: {
      id: 1234,
      uuid: 'future-reservation-uuid',
      name: 'Future Reservation',
      description: '',
      vendor: 'marianatek',
    },
    editedRule: null,
    cancelProps: { label: 'Back', onClick: jest.fn() },
  };

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/marianatek/memberships': {
        memberships: [
          { id: '1', name: 'Membership 1' },
          { id: '2', name: 'Membership 2' },
        ],
      },
      'accounts/marianatek/instructors': { instructors: [] },
      'accounts/marianatek/credits': {
        credits: [{ id: 1, name: 'Credit 1' }],
      },
      'accounts/marianatek/class-types': {
        class_types: [{ id: 1, name: 'Class type 1' }],
      },
      'accounts/marianatek/class-times': {
        class_times: { 0: { id: 0, name: '0000-01-01T04:00:00Z' } },
      },
      'accounts/marianatek/linked-locations': {
        locations: [{ name: 'Yoga', id: 123 }],
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const renderComponent = () =>
    render(FutureReservationMT, {
      props: defaultProps,
      ...createDefaultMocks({
        featureFlags: { newCustomAutomationSegment: true },
      }),
    });

  it('Renders enabled Save Condition button only when timeframe is selected with preselected All visits and does(not) have reservations', async () => {
    renderComponent();

    const hasRadio = await screen.findByLabelText('Has');
    expect(hasRadio).toBeChecked();
    const allVisits = await screen.findByLabelText('All visits');
    expect(allVisits).toBeChecked();

    const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
    expect(saveBtn).toBeDisabled();

    const relativeToToday = await screen.findByLabelText('Relative to today');
    fireEvent.click(relativeToToday);
    const atLeast = await screen.findByLabelText('At least');
    fireEvent.click(atLeast);
    await waitFor(() => expect(saveBtn).not.toBeDisabled());

    const doesNotHave = await screen.findByLabelText('Does not have');
    fireEvent.click(doesNotHave);
    await waitFor(() => expect(saveBtn).not.toBeDisabled());
  });
});
