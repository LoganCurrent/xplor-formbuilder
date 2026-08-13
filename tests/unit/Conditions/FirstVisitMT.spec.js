import { render, fireEvent, screen, waitFor } from '@testing-library/vue';
import FirstVisitMT from '@/components/Contacts/ContactLists/Conditions/MarianaTek/FirstVisitMT.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

describe('FirstVisitMT.vue enabled button', () => {
  const defaultProps = {
    condition: {
      id: 1234,
      uuid: 'first-visit-uuid',
      name: 'First Visit',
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
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const renderComponent = () =>
    render(FirstVisitMT, {
      props: defaultProps,
      ...createDefaultMocks({
        featureFlags: {
          newCustomAutomationSegment: true,
          autoClearConditionOptions: true,
        },
      }),
    });

  it('Renders enabled Save Condition button only when timeframe is selected with preselected All visit option', async () => {
    renderComponent();

    const allVisits = await screen.findByLabelText('All visits');
    expect(allVisits).toBeChecked();

    const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
    expect(saveBtn).toBeDisabled();

    const relativeToToday = await screen.findByLabelText('Relative to today');
    fireEvent.click(relativeToToday);

    await screen.findByText('IN THE PAST');
    const withinTheLast = await screen.findByLabelText('Within the last');
    fireEvent.click(withinTheLast);

    await waitFor(() => expect(saveBtn).not.toBeDisabled());
  });

  it('clears class name selections when switching from specific to any', async () => {
    renderComponent();

    const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
    expect(saveBtn).toBeDisabled();

    const relativeToToday = await screen.findByLabelText('Relative to today');
    fireEvent.click(relativeToToday);

    await screen.findByText('IN THE PAST');
    const withinTheLast = await screen.findByLabelText('Within the last');
    fireEvent.click(withinTheLast);

    const specificVisits = await screen.findByLabelText('Specific visits');
    fireEvent.click(specificVisits);

    const specificClassNames = await screen.findByLabelText(
      'Specific class name(s)'
    );
    fireEvent.click(specificClassNames);

    const [apolloSelect] = await screen.findAllByPlaceholderText('Select');
    expect(apolloSelect).toBeInTheDocument();
    fireEvent.click(apolloSelect.querySelector('.input-click-handler'));

    const className = await screen.findByText('Class type 1');
    expect(className).toBeInTheDocument();
    fireEvent.click(className);
  });
});
