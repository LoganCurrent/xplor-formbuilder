import { render, fireEvent, screen, waitFor } from '@testing-library/vue';
import TeamSettings from '@/components/GrowthSettings/TeamSettings.vue';
import authAxios from '@/api/AuthAxios';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPut,
  setupIntegrationsAuthAxiosDelete,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

const teamMembers = [
  {
    id: 1,
    first_name: 'Buster',
    last_name: 'Bluth',
    email: 'buster@example.com',
    pivot: {
      id: 1,
      permission: 'admin',
      confirmed: false,
    },
  },
  {
    id: 2,
    first_name: 'George Michael',
    last_name: 'Bluth',
    email: 'gmbluth@example.com',
    pivot: {
      id: 2,
      permission: 'manager',
      confirmed: false,
    },
  },
  {
    id: 3,
    first_name: 'Bob',
    last_name: 'Loblaw',
    email: 'bobloblaw@example.com',
    pivot: {
      id: 3,
      permission: 'creator',
      confirmed: false,
    },
  },
];

describe('TeamSettings.vue', () => {
  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/team': { members: teamMembers },
    });
    setupIntegrationsAuthAxiosPut({
      'account-user/*': { message: 'User updated' },
    });
    setupIntegrationsAuthAxiosDelete({
      'account-user/*': { message: 'User removed' },
    });
    setupIntegrationsAuthAxiosPost({
      'account-user/resend': { message: 'User updated' },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const renderComponent = async () => {
    const mocksOpts = createDefaultMocks({
      state: {
        user: {
          id: 4,
          first_name: 'Test',
          last_name: 'User',
          current_account: {
            pivot: {
              permission: 'admin',
            },
          },
        },
      },
    });
    const stubs = {
      ApolloDropdownOption: {
        template:
          '<div class="apollo-dropdown-option" @click="onClick && onClick()"><slot></slot></div>',
        props: ['onClick'],
      },
    };
    const wrapper = render(TeamSettings, {
      stubs,
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        stubs,
      },
    });

    const [teamMemberElement] = await screen.findAllByText(
      teamMembers[0].email
    );
    expect(teamMemberElement).toBeInTheDocument();

    return wrapper;
  };

  it('it loads table with all team members', async () => {
    await renderComponent();

    const rows = await screen.findAllByRole('row');
    expect(rows.length).toBe(teamMembers.length + 1); // +1 for the header row
    expect(authAxios.get).toHaveBeenCalledWith('accounts/team', {
      params: { confirmed: null },
    });
  });

  it('shows options menu when the options button is clicked', async () => {
    await renderComponent();

    const [optionsButton] = await screen.findAllByTestId('options-button');
    expect(optionsButton).toBeInTheDocument();
    await fireEvent.click(optionsButton);

    const [optionChangePermission] =
      await screen.findAllByTestId('change-button');
    expect(optionChangePermission).toBeInTheDocument();

    const [optionRemove] = await screen.findAllByTestId('remove-button');
    expect(optionRemove).toBeInTheDocument();
  });

  it('calls change permission when the change permission button is clicked', async () => {
    const mockChangePermission = jest.spyOn(
      TeamSettings.methods,
      'changePermission'
    );

    await renderComponent();

    const [optionsButton] = await screen.findAllByTestId('options-button');
    expect(optionsButton).toBeInTheDocument();
    await fireEvent.click(optionsButton);

    const [optionChangePermission] =
      await screen.findAllByTestId('change-button');
    expect(optionChangePermission).toBeInTheDocument();
    await fireEvent.click(optionChangePermission);

    const [permissionSelector] = await screen.findAllByTestId(
      'permission-selector'
    );
    expect(permissionSelector).toBeInTheDocument();
    permissionSelector.dispatchEvent(
      new CustomEvent('changeEvent', { detail: 'creator', bubbles: true })
    );

    await waitFor(() => {
      expect(mockChangePermission).toHaveBeenCalledWith(
        'creator',
        expect.objectContaining({
          id: teamMembers[0].id,
          pivot: teamMembers[0].pivot,
        })
      );
      expect(authAxios.put).toHaveBeenCalledWith(
        `account-user/${teamMembers[0].pivot.id}`,
        {
          id: teamMembers[0].pivot.id,
          permission: 'creator',
        }
      );
    });
  });

  it('calls remove when the remove button is clicked', async () => {
    const mockRemove = jest.spyOn(TeamSettings.methods, 'removeMember');

    await renderComponent();

    const [optionsButton] = await screen.findAllByTestId('options-button');
    expect(optionsButton).toBeInTheDocument();
    await fireEvent.click(optionsButton);

    const [optionRemove] = await screen.findAllByTestId('remove-button');
    expect(optionRemove).toBeInTheDocument();
    await fireEvent.click(optionRemove);

    await waitFor(() => {
      expect(mockRemove).toHaveBeenCalledWith(teamMembers[0]);
      expect(authAxios.delete).toHaveBeenCalledWith(
        `account-user/${teamMembers[0].pivot.id}`
      );
    });
  });

  it('calls resend when the resend button is clicked', async () => {
    const mockResend = jest.spyOn(TeamSettings.methods, 'sendAgain');

    await renderComponent();

    const [resendButton] = await screen.findAllByTestId('resend-button');
    expect(resendButton).toBeInTheDocument();
    await fireEvent.click(resendButton);

    await waitFor(() => {
      expect(mockResend).toHaveBeenCalledWith(teamMembers[0]);
      expect(authAxios.post).toHaveBeenCalledWith('account-user/resend', {
        account_user_id: teamMembers[0].pivot.id,
      });
    });
  });

  it('it shows a modal when the add user button is clicked', async () => {
    await renderComponent();

    const addUserButton = await screen.findByTestId('add-user-button');
    expect(addUserButton).toBeInTheDocument();
    await fireEvent.click(addUserButton);

    const modalInviteButton = await screen.findByText('Invite');
    expect(modalInviteButton).toBeInTheDocument();
    expect(modalInviteButton).toBeDisabled();
  });
});
