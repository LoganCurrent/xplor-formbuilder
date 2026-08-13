import { render, fireEvent, screen, waitFor } from '@testing-library/vue';
import MembershipCancelledMT from '@/components/Contacts/ContactLists/Conditions/MarianaTek/MembershipCancelledMT.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

describe('MembershipCancelledMT.vue enabled button', () => {
  const defaultProps = {
    condition: {
      id: 1234,
      uuid: 'membership-uuid',
      name: 'Membership Cancelled',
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

  const renderComponent = () =>
    render(MembershipCancelledMT, {
      props: defaultProps,
      ...createDefaultMocks({
        state: {
          user: { current_account: { active_vendors: ['marianatek'] } },
        },
        featureFlags: { newCustomAutomationSegment: true },
      }),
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
      await waitFor(() => expect(saveBtn).not.toBeDisabled());

      const specificMemberships = await screen.findByLabelText(
        'Specific memberships'
      );
      fireEvent.click(specificMemberships);
      await waitFor(() => expect(saveBtn).toBeDisabled());

      expect(await screen.findByLabelText('Any membership type')).toBeChecked();
      expect(
        await screen.findByLabelText('Any membership status')
      ).toBeChecked();

      const specificMembershipType = await screen.findByLabelText(
        'Specific membership type(s)'
      );
      fireEvent.click(specificMembershipType);

      const [apolloSelect] = await screen.findAllByPlaceholderText('Select');
      expect(apolloSelect).toBeInTheDocument();
      fireEvent.click(apolloSelect.querySelector('.input-click-handler'));

      const membershipType = await screen.findByText('Membership 1');
      expect(membershipType).toBeInTheDocument();
      fireEvent.click(membershipType);

      const whenDidTheyStartTheirMembership = await screen.findByText(
        'When Did They Start Their Membership?'
      );
      expect(whenDidTheyStartTheirMembership).toBeInTheDocument();

      const [, relativeToToday2] =
        await screen.findAllByLabelText('Relative to today');
      expect(relativeToToday2).toBeInTheDocument();
      fireEvent.click(relativeToToday2);

      await waitFor(async () =>
        expect(await screen.findAllByLabelText('At least')).toHaveLength(2)
      );

      const [, atLeast2] = await screen.findAllByLabelText('At least');
      expect(atLeast2).toBeInTheDocument();
      fireEvent.click(atLeast2);

      await waitFor(() => expect(saveBtn).not.toBeDisabled());
    });
  });
});
