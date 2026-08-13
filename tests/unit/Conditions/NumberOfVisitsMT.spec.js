import { render, fireEvent, screen, waitFor } from '@testing-library/vue';
import NumberOfVisitsMT from '@/components/Contacts/ContactLists/Conditions/MarianaTek/NumberOfVisitsMT.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

describe('NumberOfVisitsMT.vue ', () => {
  const defaultProps = {
    condition: {
      id: 1234,
      uuid: 'number-of-visits-uuid',
      name: 'Number of visits',
      vendor: 'marianatek',
    },
    editedRule: null,
    cancelProps: { label: 'Back', onClick: jest.fn() },
  };

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/marianatek/linked-locations': {
        locations: [{ name: 'Yoga', id: 123 }],
      },
      'accounts/marianatek/visit-statuses': {
        visit_statuses: [
          { id: 0, name: 'pending' },
          { id: 1, name: 'check in' },
        ],
      },
      'accounts/marianatek/instructors': { instructors: [] },
      'accounts/marianatek/memberships': {
        memberships: [
          { id: '1', name: 'Membership 1' },
          { id: '2', name: 'Membership 2' },
        ],
      },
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
    render(NumberOfVisitsMT, {
      props: defaultProps,
      ...createDefaultMocks({
        featureFlags: { newCustomAutomationSegment: true },
      }),
    });

  it('Renders enabled Save Condition button only when timeframe is selected with preselected All visits', async () => {
    renderComponent();

    const allVisits = await screen.findByLabelText('All visits');
    expect(allVisits).toBeChecked();

    const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
    expect(saveBtn).toBeDisabled();

    const exactly = await screen.findByLabelText('Exactly');
    fireEvent.click(exactly);

    const relativeToToday = await screen.findByLabelText('Relative to today');
    fireEvent.click(relativeToToday);

    const withinTheNext = await screen.findByLabelText('Within the next');
    fireEvent.click(withinTheNext);
    await waitFor(() => expect(saveBtn).not.toBeDisabled());
  });

  it('Renders enabled Save Condition button when all information for specific visits are selected', async () => {
    renderComponent();

    const exactly = await screen.findByLabelText('Exactly');
    fireEvent.click(exactly);

    const relativeToToday = await screen.findByLabelText('Relative to today');
    fireEvent.click(relativeToToday);

    const withinTheNext = await screen.findByLabelText('Within the next');
    fireEvent.click(withinTheNext);

    const specificVisits = await screen.findByLabelText('Specific visits');
    fireEvent.click(specificVisits);

    expect(await screen.findByLabelText('Any class name(s)')).toBeChecked();
    expect(
      await screen.findByLabelText('With any payment option')
    ).toBeChecked();
    expect(await screen.findByLabelText('Any class instructor')).toBeChecked();
    expect(await screen.findByLabelText('Any class time')).toBeChecked();
    expect(await screen.findByLabelText('Any visit status')).toBeChecked();
    expect(
      await screen.findByLabelText('Any location in my account')
    ).toBeChecked();

    const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
    await waitFor(() => expect(saveBtn).not.toBeDisabled());

    const specificClassNames = await screen.findByLabelText(
      'Specific class name(s)'
    );
    fireEvent.click(specificClassNames);

    await waitFor(() => expect(saveBtn).toBeDisabled());

    const [apolloSelect] = await screen.findAllByPlaceholderText('Select');
    expect(apolloSelect).toBeInTheDocument();
    fireEvent.click(apolloSelect.querySelector('.input-click-handler'));

    const className = await screen.findByText('Class type 1');
    expect(className).toBeInTheDocument();
    fireEvent.click(className);

    await waitFor(() => expect(saveBtn).not.toBeDisabled());

    const specificClassTimes = await screen.findByLabelText(
      'Specific class time(s)'
    );
    fireEvent.click(specificClassTimes);

    await waitFor(() => expect(saveBtn).toBeDisabled());

    const [, apolloSelect2] = await screen.findAllByPlaceholderText('Select');
    expect(apolloSelect2).toBeInTheDocument();
    fireEvent.click(apolloSelect2.querySelector('.input-click-handler'));

    const classTime = await screen.findByText('0000-01-01T04:00:00Z');
    expect(classTime).toBeInTheDocument();
    fireEvent.click(classTime);

    await waitFor(() => expect(saveBtn).not.toBeDisabled());

    const specificVisitStatus = await screen.findByLabelText(
      'Specific visit status'
    );
    fireEvent.click(specificVisitStatus);

    await waitFor(() => expect(saveBtn).toBeDisabled());

    const [, , apolloSelect3] = await screen.findAllByPlaceholderText('Select');
    expect(apolloSelect3).toBeInTheDocument();
    fireEvent.click(apolloSelect3.querySelector('.input-click-handler'));

    const visitStatus = await screen.findByText('check in');
    expect(visitStatus).toBeInTheDocument();
    fireEvent.click(visitStatus);
    await waitFor(() => expect(saveBtn).not.toBeDisabled());

    const specificLocation = await screen.findByLabelText(
      'Specific location(s) in my account'
    );
    fireEvent.click(specificLocation);

    await waitFor(() => expect(saveBtn).toBeDisabled());

    const [, , , apolloSelect4] = screen.getAllByPlaceholderText('Select');
    expect(apolloSelect4).toBeInTheDocument();
    fireEvent.click(apolloSelect4.querySelector('.input-click-handler'));

    const location = await screen.findByText('Yoga');
    expect(location).toBeInTheDocument();
    fireEvent.click(location);

    await waitFor(() => expect(saveBtn).not.toBeDisabled());
  });
});
