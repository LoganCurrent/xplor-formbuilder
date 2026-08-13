import { render, fireEvent, screen, waitFor } from '@testing-library/vue';
import FinishedACreditPackageMT from '@/components/Contacts/ContactLists/Conditions/MarianaTek/FinishedACreditPackageMT.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

describe('FinishedACreditPackageMT.vue', () => {
  const defaultProps = {
    condition: {
      id: 1234,
      uuid: 'finished-credit-package-uuid',
      name: 'Finished a Credit Package',
      description: '',
      vendor: 'marianatek',
    },
    editedRule: null,
    cancelProps: { label: 'Back', onClick: jest.fn() },
  };

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/marianatek/credits': {
        credits: [
          { id: '5555', name: 'Package 1' },
          { id: '3', name: 'Package 2' },
        ],
      },
      'accounts/marianatek/linked-locations': {
        locations: [
          { name: 'pig pilates', id: 4237 },
          { name: 'chicken yoga', id: 666 },
        ],
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const renderComponent = () =>
    render(FinishedACreditPackageMT, {
      props: defaultProps,
      ...createDefaultMocks({
        featureFlags: { newCustomAutomationSegment: true },
      }),
    });

  it('Renders enabled Save Condition button after timeframe is selecteed with All credit packages option preselected', async () => {
    renderComponent();

    const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
    expect(saveBtn).toBeDisabled();

    const allCreditPackages = await screen.findByLabelText(
      'All credit packages'
    );
    expect(allCreditPackages).toBeChecked();

    const relativeToToday = await screen.findByLabelText('Relative to today');
    fireEvent.click(relativeToToday);

    await screen.findByText('IN THE PAST');
    const withinTheLast = await screen.findByLabelText('Within the last');
    fireEvent.click(withinTheLast);

    await waitFor(() => expect(saveBtn).not.toBeDisabled());
  });

  it('Renders enabled Save Condition button after package selection with time frame preselected', async () => {
    renderComponent();

    const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
    expect(saveBtn).toBeDisabled();

    const relativeToToday = await screen.findByLabelText('Relative to today');
    fireEvent.click(relativeToToday);

    await screen.findByText('IN THE PAST');
    const withinTheLast = await screen.findByLabelText('Within the last');
    fireEvent.click(withinTheLast);

    const specificTypes = await screen.findByLabelText(
      'Specific types of credit packages'
    );
    fireEvent.click(specificTypes);

    await screen.findByText('Which Credit Package?');
    expect(saveBtn).toBeDisabled();
    expect(await screen.findByLabelText('Any credit package')).toBeChecked();

    const specificPackages = await screen.findByLabelText(
      'Specific credit package(s)'
    );
    fireEvent.click(specificPackages);
    expect(saveBtn).toBeDisabled();

    const [apolloSelect] = await screen.findAllByPlaceholderText('Select');
    expect(apolloSelect).toBeInTheDocument();
    fireEvent.click(apolloSelect.querySelector('.input-click-handler'));

    const creditPackage = await screen.findByText('Package 1');
    expect(creditPackage).toBeInTheDocument();
    fireEvent.click(creditPackage);

    const lessThan = await screen.findByLabelText('Less Than');
    fireEvent.click(lessThan);

    await waitFor(() => expect(saveBtn).not.toBeDisabled());
  });
});
