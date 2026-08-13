import { shallowMount } from '@vue/test-utils';
import TeamSettings from '@/components/Settings/TeamSettings.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
import flushPromises from 'flush-promises';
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
    pivot: { id: 1, permission: 'admin', confirmed: false },
  },
  {
    id: 2,
    first_name: 'George Michael',
    last_name: 'Bluth',
    pivot: { id: 2, permission: 'manager', confirmed: false },
  },
];

describe('Settings/TeamSettings.vue', () => {
  let wrapper;
  const mocksOpts = createDefaultMocks({
    state: {
      user: {
        id: 99,
        current_account: { pivot: { permission: 'admin' } },
      },
    },
  });

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/team': { members: teamMembers },
    });
    setupIntegrationsAuthAxiosPut({
      'account-user/*': { message: 'User updated' },
    });
    setupIntegrationsAuthAxiosDelete({
      'account-user/*': {},
    });
    setupIntegrationsAuthAxiosPost({
      'account-user/resend': {},
    });
    wrapper = shallowMount(TeamSettings, {
      ...mocksOpts,
      stubs: [
        'NewUserModal',
        'ApolloPopover',
        'ApolloDropdownOption',
        'BrandbotTable',
        'BbCard',
        'ApolloButton',
        'ApolloSelect',
      ],
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('sets member.change to true when handleCommand is called with change', async () => {
    await nextTick();

    wrapper.setData({ members: teamMembers });
    const member = wrapper.vm.members[0];

    wrapper.vm.handleCommand('change', member);

    expect(wrapper.vm.members.find((m) => m.id === member.id).change).toBe(
      true
    );
  });

  it('sets member.change to false and updates pivot.permission when changePermission succeeds', async () => {
    setupIntegrationsAuthAxiosPut({
      'account-user/*': { message: 'Permission changed' },
    });
    wrapper.setData({
      members: [
        {
          ...teamMembers[0],
          change: true,
        },
      ],
    });
    const member = wrapper.vm.members[0];

    await wrapper.vm.changePermission('creator', member);
    await flushPromises();

    const updated = wrapper.vm.members.find((m) => m.id === member.id);
    expect(updated.change).toBe(false);
    expect(updated.pivot.permission).toBe('creator');
  });
});
