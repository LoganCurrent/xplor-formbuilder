import { mount } from '@vue/test-utils';
import authAxios from '@/api/AuthAxios';
import NewUserModal from '@/components/GrowthSettings/NewUserModal.vue';
import EventBus from '@/event-bus';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('NewUserModal.vue', () => {
  let wrapper;

  beforeEach(() => {
    setupIntegrationsAuthAxiosPost({
      'account-user': {},
    });
    wrapper = mount(NewUserModal, { ...createDefaultMocks() });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('renders modal with correct title', () => {
    expect(wrapper.find('.modal-header').exists()).toBe(true);
    expect(wrapper.find('.modal-header').text()).toContain(
      'Add New Team Member'
    );
  });

  it('initializes with correct elements', () => {
    expect(wrapper.findAll('xpl-input').length).toBe(3);
    expect(wrapper.findAll('xpl-select').length).toBe(1);

    const labels = wrapper.findAll('label');
    expect(labels.length).toBe(4);
    expect(labels[0].text()).toBe('Email');
    expect(labels[1].text()).toBe('First Name');
    expect(labels[2].text()).toBe('Last Name');
    expect(labels[3].text()).toBe('Permissions');

    const submitButton = wrapper.find('xpl-button');
    expect(submitButton.exists()).toBe(true);
  });

  it('calls inviteMember when the invite button is clicked', async () => {
    const inviteButton = wrapper.find('xpl-button');
    const mockInviteMember = jest.spyOn(wrapper.vm, 'inviteMember');
    // fill in form fields
    await wrapper.setData({
      first_name: 'Test',
      last_name: 'User',
      email: 'test@example.com',
      permission: 'Admin',
    });

    await inviteButton.trigger('click');

    expect(mockInviteMember).toHaveBeenCalled();
  });

  it('invite button is disabled when the data is incomplete', async () => {
    const inviteButton = wrapper.find('xpl-button');

    await wrapper.setData({
      first_name: 'Test',
      last_name: 'User',
    });

    await nextTick();

    expect(inviteButton.element.disabled).toBe(true);
  });

  it('sets the correct default data', () => {
    expect(typeof NewUserModal.data).toBe('function');
    const defaultData = NewUserModal.data();
    expect(defaultData.email).toBe(null);
    expect(defaultData.first_name).toBe(null);
    expect(defaultData.last_name).toBe(null);
    expect(defaultData.permission).toBe(null);
    expect(defaultData.loading).toBe(false);
  });

  it('closes the modal when closeModal is called', () => {
    const mockEmit = jest.spyOn(EventBus, '$emit');
    wrapper.vm.closeModal();
    expect(mockEmit).toHaveBeenCalledWith('newUserModal.close');
  });

  it('invites a member when inviteMember is called', async () => {
    const mockCloseModal = jest.spyOn(wrapper.vm, 'closeModal');
    await wrapper.setData({
      first_name: 'Test',
      last_name: 'User',
      email: 'test@example.com',
      permission: 'Admin',
    });

    await wrapper.vm.inviteMember();
    expect(authAxios.post).toHaveBeenCalledWith('account-user', {
      first_name: 'Test',
      last_name: 'User',
      email: 'test@example.com',
      permission: 'admin',
    });
    expect(wrapper.vm.loading).toBe(false);
    expect(mockCloseModal).toHaveBeenCalled();
  });
});
