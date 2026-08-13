import { render, fireEvent, screen, waitFor } from '@testing-library/vue';
import StartsCreditPackageMT from '@/components/Contacts/ContactLists/Conditions/MarianaTek/StartsCreditPackageMT';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

describe('StartsCreditPackageMT.vue', () => {
  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/marianatek/credits': {
        credits: [
          { id: '5555', name: 'Package 1' },
          { id: '3', name: 'Package 2' },
        ],
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const renderComponent = () => {
    return render(StartsCreditPackageMT, {
      ...createDefaultMocks({
        featureFlags: {
          newCustomAutomationSegment: true,
        },
      }),
      propsData: {
        condition: {
          id: 1234,
          uuid: 'starts-a-credit-package-uuid',
          name: 'Starts a Credit Package',
          description: '',
          vendor: 'marianatek',
        },
        editedRule: null,
        cancelProps: { label: 'Back', onClick: jest.fn() },
      },
    });
  };

  it('Renders enabled Save Condition button after timeframe is selecteed with Any package option preselected', async () => {
    renderComponent();

    const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
    expect(saveBtn).toBeInTheDocument();
    expect(saveBtn).toBeDisabled();

    const relativeRadio = await screen.findByLabelText('Relative to today');
    expect(relativeRadio).toBeInTheDocument();
    fireEvent.click(relativeRadio);

    const exactlyRadio = await screen.findByLabelText('Exactly');
    expect(exactlyRadio).toBeInTheDocument();
    fireEvent.click(exactlyRadio);

    // Check that any package option is preselected (uses ApolloChoicelist via BooleanField)
    const anyPackageOptions = await screen.findByLabelText(
      'All credit packages'
    );
    expect(anyPackageOptions).toBeChecked();
    fireEvent.click(anyPackageOptions);

    await waitFor(() => {
      expect(saveBtn).not.toBeDisabled();
    });
  });

  it('Renders enabled Save Condition button after package selection with time frame preselected', async () => {
    renderComponent();

    const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
    expect(saveBtn).toBeInTheDocument();
    expect(saveBtn).toBeDisabled();

    const relativeRadio = await screen.findByLabelText('Relative to today');
    expect(relativeRadio).toBeInTheDocument();
    fireEvent.click(relativeRadio);

    const exactlyRadio = await screen.findByLabelText('Exactly');
    expect(exactlyRadio).toBeInTheDocument();
    fireEvent.click(exactlyRadio);

    // Select specific types (uses ApolloChoicelist via BooleanField)
    const specificPackageOption =
      await screen.findByLabelText('Specific types');
    expect(specificPackageOption).toBeInTheDocument();
    fireEvent.click(specificPackageOption);

    // Which Credit Package?
    expect(
      await screen.findByText('Which Credit Package?')
    ).toBeInTheDocument();

    // Check that button is disabled, since the array of selected packages is empty
    expect(saveBtn).toBeDisabled();

    const [apolloSelect] = await screen.findAllByPlaceholderText('Select');
    expect(apolloSelect).toBeInTheDocument();
    fireEvent.click(apolloSelect.querySelector('.input-click-handler'));

    const creditPackage = await screen.findByText('Package 1');
    expect(creditPackage).toBeInTheDocument();
    fireEvent.click(creditPackage);

    await waitFor(() => {
      expect(saveBtn).not.toBeDisabled();
    });
  });
});
