import { render, fireEvent, screen, waitFor } from '@testing-library/vue';
import MembershipExpirationMT from '@/components/Contacts/ContactLists/Conditions/MarianaTek/MembershipExpirationMT.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

describe('MembershipExpirationMT.vue ', () => {
  const defaultProps = {
    condition: {
      id: 1234,
      uuid: 'membership-uuid',
      name: 'Membership Expiration',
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
      'accounts/marianatek/membership-statuses': {
        membership_statuses: {
          0: { id: 0, name: 'active' },
          1: { id: 2, name: 'cancelled' },
        },
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const defaultMocksOpts = createDefaultMocks({
    featureFlags: { newCustomAutomationSegment: true },
  });

  const renderComponent = () =>
    render(MembershipExpirationMT, {
      props: defaultProps,
      ...defaultMocksOpts,
    });

  describe('Enabling Save button', () => {
    it('Renders enabled Save Condition button only when timeframe is selected with preselected All memberships', async () => {
      renderComponent();

      const allMemberships = await screen.findByLabelText('All memberships');
      expect(allMemberships).toBeChecked();

      const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
      expect(saveBtn).toBeDisabled();

      const relativeToToday = await screen.findByLabelText('Relative to today');
      fireEvent.click(relativeToToday);

      const atLeast = await screen.findByLabelText('At least');
      fireEvent.click(atLeast);
      expect(saveBtn).toBeDisabled();

      await waitFor(() => expect(saveBtn).not.toBeDisabled());
    });

    it('Renders enabled Save Condition button when all information for specific membership are selected', async () => {
      renderComponent();

      const saveBtn = await screen.findByTestId('sidebar-footer-save-button');
      expect(saveBtn).toBeDisabled();

      const relativeToToday = await screen.findByLabelText('Relative to today');
      fireEvent.click(relativeToToday);

      const atLeast = await screen.findByLabelText('At least');
      fireEvent.click(atLeast);

      const specificMemberships = await screen.findByLabelText(
        'Specific memberships'
      );
      fireEvent.click(specificMemberships);

      const anyMembership = await screen.findByLabelText('Any membership');
      expect(anyMembership).toBeChecked();
      expect(saveBtn).not.toBeDisabled();

      const specificMembershipType = await screen.findByLabelText(
        'Select membership(s)'
      );
      fireEvent.click(specificMembershipType);

      const [apolloSelect] = await screen.findAllByPlaceholderText('Select');
      expect(apolloSelect).toBeInTheDocument();
      fireEvent.click(apolloSelect.querySelector('.input-click-handler'));

      const membershipType = await screen.findByText('Membership 1');
      expect(membershipType).toBeInTheDocument();
      fireEvent.click(membershipType);

      await waitFor(() => expect(saveBtn).not.toBeDisabled());
    });
  });
});
