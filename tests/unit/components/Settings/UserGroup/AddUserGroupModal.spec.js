import { shallowMount } from '@vue/test-utils';
import AddUserGroupModal from '@/components/Settings/AddUserGroupModal.vue';
import ApolloFilterableSelect from '@/components/lib/ApolloFilterableSelect.vue';
import EventBus from '@/event-bus';
import authAxios from '@/api/AuthAxios';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/event-bus');

const teamChoices = (team) =>
  (team || []).map((member) => ({ label: member.email, value: member }));

describe('AddUserGroupModal.vue', () => {
  const members = [
    {
      id: 13158,
      email: 'user_one@xplortechnologies.com',
    },
    {
      id: 13198,
      email: 'user_one@xplortechnologies.com',
    },
  ];

  const mockAddToGroup = {
    id: 100,
    name: 'Test Group',
  };

  let wrapper;
  let mocksOpts;

  beforeEach(() => {
    setupIntegrationsAuthAxiosPost({
      'account-user/user-group/add': { message: 'User added successfully' },
    });

    mocksOpts = createDefaultMocks();

    wrapper = shallowMount(AddUserGroupModal, {
      propsData: {
        addToGroup: mockAddToGroup,
        team: members,
      },
      ...mocksOpts,
      stubs: {
        ApolloFilterableSelect: {
          name: 'ApolloFilterableSelect',
          template: '<div class="apollo-filterable-select-stub" />',
          props: ['modelValue', 'choices', 'placeholder', 'valueKey', 'mode'],
        },
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    jest.clearAllMocks();
  });

  it('renders correctly', () => {
    expect(wrapper.exists()).toBe(true);
    expect(wrapper.find('.modal').exists()).toBe(true);
    expect(wrapper.text()).toContain(`Add User to ${mockAddToGroup.name}`);
  });

  it('renders ApolloFilterableSelect component with correct props', () => {
    const select = wrapper.findComponent(ApolloFilterableSelect);
    expect(select.exists()).toBe(true);
    expect(select.props('choices')).toEqual(teamChoices(members));
    expect(select.props('placeholder')).toBe('Select a team member');
    expect(select.props('valueKey')).toBe('id');
    expect(select.props('mode')).toBe('multi');
  });

  it('enables Add button when users are selected', async () => {
    expect(wrapper.find('.xpl-button--primary').element.disabled).toBe(true);

    const select = wrapper.findComponent(ApolloFilterableSelect);
    select.vm.$emit('update:modelValue', [members[0]]);
    select.vm.$emit('input', [members[0]]);
    await nextTick();

    const addButton = wrapper.find('.xpl-button--primary');
    expect(addButton.attributes('disabled')).toBeUndefined();
  });

  it('closes modal when close button is clicked', async () => {
    const closeButton = wrapper.find('.btn-close-wrapper');
    await closeButton.trigger('click');

    expect(EventBus.$emit).toHaveBeenCalledWith('add_user_group.close');
  });

  it('calls add() when a user is selected and "Add" button is clicked', async () => {
    const selectedUser = members[0];
    await wrapper.setData({ users: [selectedUser] });

    await wrapper.find('button.xpl-button--primary').trigger('click');

    expect(authAxios.post).toHaveBeenCalledWith('account-user/user-group/add', {
      user_ids: [selectedUser.id],
      user_group_id: mockAddToGroup.id,
    });

    await flushPromises();
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'User added successfully',
    });
  });
});
