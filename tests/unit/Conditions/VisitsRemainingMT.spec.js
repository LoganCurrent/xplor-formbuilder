import { render, fireEvent, screen, waitFor } from '@testing-library/vue';
import VisitsRemainingMT from '@/components/Contacts/ContactLists/Conditions/MarianaTek/VisitsRemainingMT.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

describe('VisitsRemainingMT.vue ', () => {
  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/marianatek/credits': {
        credits: [{ name: 'Credit Package 1', id: '1' }],
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const renderComponent = () => {
    return render(VisitsRemainingMT, {
      ...createDefaultMocks({
        featureFlags: {
          newCustomAutomationSegment: true,
        },
      }),
      propsData: {
        condition: {
          id: 1234,
          uuid: 'visits-remaining-uuid',
          name: 'Visits Remaining MT',
          description: '',
          vendor: 'marianatek',
        },
        editedRule: null,
        cancelProps: { label: 'Back', onClick: jest.fn() },
      },
    });
  };

  it('Renders enabled Save Condition button only when timeframe is selected with preselected All packages', async () => {
    renderComponent();

    // Check that All packages is preselected (uses ApolloChoicelist via BooleanField)
    const allPackagesRadio = await screen.findByLabelText(
      'All credit packages'
    );
    expect(allPackagesRadio).toBeChecked();

    const hasRadio = await screen.findByLabelText('Has');
    expect(hasRadio).toBeChecked();

    const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
    expect(saveBtn).toBeInTheDocument();
    expect(saveBtn).toBeDisabled();

    const exactlyRadio = await screen.findByLabelText('Exactly');
    expect(exactlyRadio).toBeInTheDocument();
    fireEvent.click(exactlyRadio);

    // Button should be enabled
    await waitFor(() => {
      expect(saveBtn).not.toBeDisabled();
    });
  });

  it('Renders enabled Save Condition button when all information for specific credit packages are selected', async () => {
    renderComponent();

    const exactlyRadio = await screen.findByLabelText('Exactly');
    expect(exactlyRadio).toBeInTheDocument();
    fireEvent.click(exactlyRadio);

    // Change to specific types (uses ApolloChoicelist via BooleanField)
    const specificTypesRadio = await screen.findByLabelText(
      'Specific types of credit packages'
    );
    expect(specificTypesRadio).toBeInTheDocument();
    fireEvent.click(specificTypesRadio);

    const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
    expect(saveBtn).not.toBeDisabled();

    // Change to specific credit package (uses ApolloChoicelist via MultiSelectField)
    const specificCreditPackageRadio = await screen.findByLabelText(
      'Specific credit package(s)'
    );
    expect(specificCreditPackageRadio).toBeInTheDocument();
    fireEvent.click(specificCreditPackageRadio);

    await waitFor(() => {
      expect(saveBtn).toBeDisabled();
    });

    const [apolloSelect] = await screen.findAllByPlaceholderText('Select');
    expect(apolloSelect).toBeInTheDocument();
    fireEvent.click(apolloSelect.querySelector('.input-click-handler'));

    const creditPackage = await screen.findByText('Credit Package 1');
    expect(creditPackage).toBeInTheDocument();
    fireEvent.click(creditPackage);

    await waitFor(() => {
      expect(saveBtn).not.toBeDisabled();
    });
  });
});
