import { shallowMount } from '@vue/test-utils';
import UserGroups from '@/components/Settings/UserGroups.vue';
import authAxios from '@/api/AuthAxios';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';
import flushPromises from 'flush-promises';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/event-bus');

describe('UserGroups.vue', () => {
  let wrapper;
  let mocksOpts;

  const mockUserGroups = [
    {
      id: 1240,
      uuid: '9b724d2a-03cb-4d60-9673-0ca28e852c1c',
      account_id: 3494,
      name: 'New user group',
      created_at: '2025-03-05 11:32:47',
      updated_at: '2025-03-05 11:32:47',
      deleted_at: null,
      is_created_by_hq: 0,
      users: [
        {
          id: 13198,
          email: 'edu.cremon+staging@gmail.com',
          first_name: 'Edu',
          last_name: 'Staging',
          user_group_id: 1240,
          group_name: 'New user group',
          permission: 'manager',
          groups: ['New user group name 2', 'New user group', 'New user group'],
        },
      ],
      synced_child_accounts: 0,
    },
    {
      id: 1239,
      uuid: 'ae78894f-13ac-466f-8505-755f3925c6f2',
      account_id: 3494,
      name: 'New user group',
      created_at: '2025-03-05 11:29:12',
      updated_at: '2025-03-05 11:29:12',
      deleted_at: null,
      is_created_by_hq: 0,
      users: [
        {
          id: 13158,
          email: 'cathryn.supko@xplortechnologies.com',
          first_name: 'Cathryn',
          last_name: 'Supko',
          user_group_id: 1239,
          group_name: 'New user group',
          permission: 'admin',
          groups: [
            'ho-52',
            'Chris Testing User Group Syncing',
            'New user group',
          ],
        },
        {
          id: 13198,
          email: 'edu.cremon+staging@gmail.com',
          first_name: 'Edu',
          last_name: 'Staging',
          user_group_id: 1239,
          group_name: 'New user group',
          permission: 'manager',
          groups: ['New user group name 2', 'New user group', 'New user group'],
        },
      ],
      synced_child_accounts: 0,
    },
  ];

  const mockTeamMembers = [
    {
      id: 201,
      email: 'jane.smith@example.com',
      first_name: 'Jane',
      last_name: 'Smith',
    },
  ];

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'account-user/user-group': { user_groups: mockUserGroups },
      'accounts/team': { members: mockTeamMembers },
    });
    setupIntegrationsAuthAxiosPost({
      'account-user/user-group/remove': {
        message: 'User removed successfully',
      },
    });
    setupIntegrationsAuthAxiosPut({
      'account-user/user-group/archive/*': {
        message: 'Group archived successfully',
      },
      'account-user/user-group/sync/*': {
        message: 'User group synced to child accounts',
      },
    });

    mocksOpts = createDefaultMocks();

    const stubs = ['NewUserGroupModal', 'AddUserGroupModal'];

    wrapper = shallowMount(UserGroups, {
      ...mocksOpts,
      stubs,
      global: {
        ...mocksOpts.global,
        stubs,
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    jest.clearAllMocks();
  });

  it('renders the Create a New User Group component correctly', async () => {
    await nextTick();

    expect(wrapper.exists()).toBe(true);
    expect(wrapper.find('button.xpl-button--primary').text()).toBe(
      'Create a New User Group'
    );
  });

  it('fetches user groups on component creation', async () => {
    await nextTick();

    expect(authAxios.get).toHaveBeenCalledWith('account-user/user-group');
    expect(wrapper.vm.groups).toEqual(mockUserGroups);
  });

  it('toggles group options', async () => {
    await nextTick();

    const group = wrapper.vm.groups[0];
    wrapper.vm.toggleOptions(group);

    expect(wrapper.vm.groups.find((g) => g.id === group.id).options).toBe(true);
  });

  it('removes user from group with confirmation', async () => {
    const confirmSpy = jest.spyOn(window, 'confirm').mockReturnValue(true);

    await nextTick();

    const userId = 101;
    const groupId = 1;

    await wrapper.vm.removeFromGroup(userId, groupId);
    await flushPromises();

    expect(confirmSpy).toHaveBeenCalledWith(
      'Are you sure you want to remove this user from this group?'
    );
    expect(authAxios.post).toHaveBeenCalledWith(
      'account-user/user-group/remove',
      {
        user_id: userId,
        user_group_id: groupId,
      }
    );
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'User removed successfully',
    });
  });

  it('renders AddUserGroupModal when addToGroup is set', async () => {
    await wrapper.setData({ addToGroup: mockUserGroups[0] });
    await nextTick();

    const addUserGroupModal = wrapper.findComponent({
      name: 'AddUserGroupModal',
    });
    expect(addUserGroupModal.exists()).toBe(true);

    expect(addUserGroupModal.props('addToGroup')).toEqual(mockUserGroups[0]);
    expect(addUserGroupModal.props('team')).toEqual(mockTeamMembers);
  });

  it('canEditGroup returns false for HQ groups in child accounts', () => {
    mocksOpts.mocks.$store.getters.isHQ = false;
    wrapper = shallowMount(UserGroups, {
      ...mocksOpts,
      stubs: ['NewUserGroupModal', 'AddUserGroupModal'],
    });

    const hqGroup = { is_created_by_hq: true };
    expect(wrapper.vm.canEditGroup(hqGroup)).toBe(false);
  });

  it('canArchiveGroup respects HQ permissions', () => {
    mocksOpts.mocks.$store.getters.isHQ = true;
    wrapper = shallowMount(UserGroups, {
      ...mocksOpts,
      stubs: ['NewUserGroupModal', 'AddUserGroupModal'],
    });

    const group = { is_created_by_hq: false };
    expect(wrapper.vm.canArchiveGroup(group)).toBe(true);

    mocksOpts.mocks.$store.getters.isHQ = false;
    wrapper = shallowMount(UserGroups, {
      ...mocksOpts,
      stubs: ['NewUserGroupModal', 'AddUserGroupModal'],
    });

    const hqGroup = { is_created_by_hq: true };
    expect(wrapper.vm.canArchiveGroup(hqGroup)).toBe(false);

    // Test case 4: Child account can archive non-HQ groups
    const nonHqGroup = { is_created_by_hq: false };
    expect(wrapper.vm.canArchiveGroup(nonHqGroup)).toBe(true);
  });

  it('confirmArchive handles HQ and non-HQ accounts differently', async () => {
    mocksOpts.mocks.$store.getters.isHQ = true;
    wrapper = shallowMount(UserGroups, {
      ...mocksOpts,
      stubs: ['NewUserGroupModal', 'AddUserGroupModal'],
    });
    wrapper.setData({ groups: [{ id: 1, options: true }] });

    const group = wrapper.vm.groups[0];
    wrapper.vm.confirmArchive(group);
    expect(wrapper.vm.groupToArchive).toEqual(group);
    expect(wrapper.vm.groups.find((g) => g.id === 1).options).toBe(false);

    mocksOpts.mocks.$store.getters.isHQ = false;
    setupIntegrationsAuthAxiosGet({
      'account-user/user-group': { user_groups: [{ id: 2, options: false }] },
      'accounts/team': { members: mockTeamMembers },
    });
    setupIntegrationsAuthAxiosPut({
      'account-user/user-group/archive/*': {
        message: 'Group archived successfully',
      },
    });
    wrapper = shallowMount(UserGroups, {
      ...mocksOpts,
      stubs: ['NewUserGroupModal', 'AddUserGroupModal'],
    });
    wrapper.setData({ groups: [{ id: 2, options: true }] });

    const fetchUserGroupsSpy = jest.spyOn(wrapper.vm, 'fetchUserGroups');

    const nonHqGroup = wrapper.vm.groups[0];
    await wrapper.vm.confirmArchive(nonHqGroup);
    await flushPromises();

    expect(authAxios.put).toHaveBeenCalledWith(
      'account-user/user-group/archive/2'
    );
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Group archived successfully',
    });
    expect(fetchUserGroupsSpy).toHaveBeenCalled();
    await nextTick();
    expect(wrapper.vm.groups.find((g) => g.id === 2).options).toBe(false);
  });

  it('closeAllOptions sets all group options to false', async () => {
    await nextTick();

    wrapper.setData({
      groups: [
        { id: 1, name: 'Group 1', options: true },
        { id: 2, name: 'Group 2', options: true },
      ],
    });

    wrapper.vm.closeAllOptions();

    expect(wrapper.vm.groups.every((g) => !g.options)).toBe(true);
  });

  it('shows Archive link only when canArchiveGroup returns true and calls confirmArchive when clicked', async () => {
    mocksOpts.mocks.$store.getters.isHQ = true;

    setupIntegrationsAuthAxiosGet({
      'account-user/user-group': { user_groups: mockUserGroups },
      'accounts/team': { members: mockTeamMembers },
    });

    wrapper = shallowMount(UserGroups, {
      ...mocksOpts,
      stubs: ['NewUserGroupModal', 'AddUserGroupModal'],
    });

    await nextTick();

    wrapper.vm.toggleOptions(wrapper.vm.groups[0]);
    await nextTick();

    const testGroup = wrapper.vm.groups[0];
    const confirmArchiveSpy = jest.spyOn(wrapper.vm, 'confirmArchive');
    const archiveLink = wrapper.find('.dropdown-item.text-danger');
    expect(archiveLink.exists()).toBe(true);
    expect(archiveLink.text()).toBe('Archive');

    archiveLink.trigger('click');
    expect(confirmArchiveSpy).toHaveBeenCalledWith(testGroup);
    expect(wrapper.vm.groups.find((g) => g.id === testGroup.id).options).toBe(
      false
    );
  });

  it('syncs user group to child accounts when HQ user clicks sync', async () => {
    mocksOpts.mocks.$store.getters.isHQ = true;

    setupIntegrationsAuthAxiosGet({
      'account-user/user-group': { user_groups: mockUserGroups },
      'accounts/team': { members: mockTeamMembers },
    });
    setupIntegrationsAuthAxiosPut({
      'account-user/user-group/archive/*': {
        message: 'Group archived successfully',
      },
      'account-user/user-group/sync/*': {
        message: 'User group synced to child accounts',
      },
    });

    wrapper = shallowMount(UserGroups, {
      ...mocksOpts,
      stubs: ['NewUserGroupModal', 'AddUserGroupModal'],
    });

    await nextTick();

    const group = wrapper.vm.groups[0];
    wrapper.vm.toggleOptions(group);
    await nextTick();

    const syncLink = wrapper.find(
      '[data-test="sync-user-group-to-all-child-accounts"]'
    );
    await syncLink.trigger('click');
    await flushPromises();

    expect(authAxios.put).toHaveBeenCalledWith(
      'account-user/user-group/sync/1240'
    );
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'User group synced to child accounts',
    });
    expect(wrapper.vm.groups.find((g) => g.id === group.id).options).toBe(
      false
    );
  });
});
