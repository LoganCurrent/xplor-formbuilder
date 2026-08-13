import { render, fireEvent, screen, waitFor } from '@testing-library/vue';
import AllTimeVisitsMT from '@/components/Contacts/ContactLists/Conditions/MarianaTek/AllTimeVisitsMT.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

describe('AllTimeVisitsMT.vue', () => {
  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/marianatek/linked-locations': {
        locations: [{ name: 'Yoga', id: 123 }],
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const renderComponent = () => {
    return render(AllTimeVisitsMT, {
      ...createDefaultMocks({
        featureFlags: { newCustomAutomationSegment: true },
      }),
      propsData: {
        condition: {
          id: 1234,
          uuid: 'all-time-visits-uuid',
          name: 'All Time Visits',
          description: '',
          vendor: 'marianatek',
        },
        editedRule: null,
        cancelProps: { label: 'Back', onClick: jest.fn() },
      },
    });
  };

  describe('Enabling Save button', () => {
    it('Renders enabled Save Condition button only when timeframe is selected with preselected Any locations', async () => {
      renderComponent();

      // Check that Any location option is preselected (uses ApolloChoicelist via BooleanField)
      const anyLocationRadio = await screen.findByLabelText(
        'Any location in my account'
      );
      expect(anyLocationRadio).toBeChecked();

      const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
      expect(saveBtn).toBeInTheDocument();
      expect(saveBtn).toBeDisabled();

      const exactlyRadio = await screen.findByLabelText('Exactly');
      fireEvent.click(exactlyRadio);

      await waitFor(() => {
        expect(saveBtn).not.toBeDisabled();
      });
    });

    it('Renders enabled Save Condition button when all information for specific location are selected', async () => {
      renderComponent();
      const exactlyRadio = await screen.findByLabelText('Exactly');
      expect(exactlyRadio).toBeInTheDocument();
      fireEvent.click(exactlyRadio);

      // Change to specific location (uses ApolloChoicelist via BooleanField)
      const specificLocationRadio = await screen.findByLabelText(
        'Specific location(s) in my account'
      );
      fireEvent.click(specificLocationRadio);

      const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
      expect(saveBtn).toBeDisabled();

      const [apolloSelect] = await screen.findAllByPlaceholderText('Select');
      expect(apolloSelect).toBeInTheDocument();
      fireEvent.click(apolloSelect.querySelector('.input-click-handler'));

      const yogaLocation = await screen.findByText('Yoga');
      expect(yogaLocation).toBeInTheDocument();
      fireEvent.click(yogaLocation);
    });
  });
});
