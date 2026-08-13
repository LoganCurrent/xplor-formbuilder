import { mount } from '@vue/test-utils';
import NewUserGroupModal from '@/components/Settings/NewUserGroupModal.vue';
import EventBus from '@/event-bus';
import authAxios from '@/api/AuthAxios';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPost,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));
jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

const mountWrapper = (editableGroup = false) => {
  return mount(NewUserGroupModal, {
    propsData: {
      editableGroup,
    },
    ...createDefaultMocks(),
  });
};

describe('NewUserGroupModal', () => {
  beforeEach(() => {
    setupIntegrationsAuthAxiosPost({
      'account-user/user-group': { message: 'Created' },
    });
    setupIntegrationsAuthAxiosPut({
      'account-user/user-group/*': { message: 'Updated' },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    jest.clearAllMocks();
  });

  it('initializes with correct elements', () => {
    const wrapper = mountWrapper();
    const nameInput = wrapper.find('input[placeholder="Name"]');
    expect(nameInput.exists()).toBe(true);

    const checkbox = wrapper.find('input[placeholder="Sync"]');
    expect(checkbox.exists()).toBe(true);
  });

  it('Should show create if editable group is false', async () => {
    const wrapper = mountWrapper();

    const createUserGroupButton = wrapper.find('button');
    expect(createUserGroupButton.exists()).toBe(true);
    expect(createUserGroupButton.text()).toBe('Create');
  });

  it('Should show edit if editable group is true', async () => {
    const wrapper = mountWrapper(true);
    const createUserGroupButton = wrapper.find('button');
    expect(createUserGroupButton.exists()).toBe(true);
    expect(createUserGroupButton.text()).toBe('Edit');
  });

  it('calls doGroup when create button is clicked', async () => {
    const wrapper = mountWrapper();

    const createUserGroupButton = wrapper.find('button');
    const mockDoGroup = jest.spyOn(wrapper.vm, 'doGroup');

    await wrapper.setData({
      name: 'Test',
      isChecked: true,
    });

    await createUserGroupButton.trigger('click');

    expect(mockDoGroup).toHaveBeenCalled();
  });

  it('creates a user group via authAxios when Create is clicked', async () => {
    const mocksOpts = createDefaultMocks({ getters: { isHQ: true } });
    const wrapper = mount(NewUserGroupModal, {
      propsData: { editableGroup: false },
      ...mocksOpts,
    });

    await wrapper.setData({ name: 'Sales Team', isChecked: true });
    await wrapper.find('button').trigger('click');
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('account-user/user-group', {
      name: 'Sales Team',
      sync: true,
    });
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Created',
    });
    expect(EventBus.$emit).toHaveBeenCalledWith('user_group.close');
  });

  it('updates a user group via authAxios when Edit is clicked', async () => {
    const mocksOpts = createDefaultMocks();
    const editableGroup = { id: 42, name: 'Old Name' };
    const wrapper = mount(NewUserGroupModal, {
      propsData: { editableGroup },
      ...mocksOpts,
    });

    await wrapper.setData({ name: 'Renamed Group' });
    await wrapper.find('button').trigger('click');
    await flushPromises();

    expect(authAxios.put).toHaveBeenCalledWith('account-user/user-group/42', {
      name: 'Renamed Group',
      sync: false,
    });
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Updated',
    });
  });

  it('does call doGroup when required data is missing', async () => {
    const wrapper = mountWrapper();
    wrapper.vm.doGroup = jest.fn();

    const createUserGroupButton = wrapper.find('button');
    const mockDoGroup = jest.spyOn(wrapper.vm, 'doGroup');

    await wrapper.setData({
      isChecked: true,
    });

    await createUserGroupButton.trigger('click');

    expect(mockDoGroup).not.toHaveBeenCalled();
  });

  it('closes the modal when closeModal is called', () => {
    const wrapper = mountWrapper();
    const mockEmit = jest.spyOn(EventBus, '$emit');
    wrapper.vm.closeModal();
    expect(mockEmit).toHaveBeenCalledWith('user_group.close');
  });
});
