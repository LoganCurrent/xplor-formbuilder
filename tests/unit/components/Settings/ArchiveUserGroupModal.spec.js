import { mount } from '@vue/test-utils';
import ArchiveUserGroupModal from '@/components/Settings/ArchiveUserGroupModal.vue';
import authAxios from '@/api/AuthAxios';
import EventBus from '@/event-bus';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';

// Helper function to flush promises
const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

describe('ArchiveUserGroupModal.vue', () => {
  let wrapper;
  let mocksOpts;

  beforeEach(() => {
    setupIntegrationsAuthAxiosPut({
      'account-user/user-group/archive/*': { message: 'User Group Archived' },
    });
    mocksOpts = createDefaultMocks();

    wrapper = mount(ArchiveUserGroupModal, {
      propsData: {
        group: {
          id: 1,
          name: 'Test Group',
        },
      },
      ...mocksOpts,
      attachTo: document.body,
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    wrapper.unmount();
    jest.clearAllMocks();
  });

  it('renders the modal correctly', () => {
    expect(wrapper.find('.modal.show').exists()).toBe(true);
  });

  it('renders modal with correct title', () => {
    expect(wrapper.find('.archive-modal-header').text()).toContain(
      'Archive User Group'
    );
  });

  it('displays the group name in the confirmation message', () => {
    expect(wrapper.find('.archive-modal-body').text()).toContain('Test Group');
  });

  it('has a cancel button', () => {
    const cancelButton = wrapper.findAll('.xpl-button').at(0);
    expect(cancelButton.exists()).toBe(true);
    expect(cancelButton.text()).toBe('Cancel');
  });

  it('has an archive button', () => {
    const archiveButton = wrapper.findAll('.xpl-button').at(1);
    expect(archiveButton.exists()).toBe(true);
    expect(archiveButton.text()).toBe('Archive');
    expect(archiveButton.classes()).toContain('xpl-button--danger');
  });

  it('emits event via EventBus when closeModal is called', async () => {
    wrapper.vm.closeModal();
    expect(EventBus.$emit).toHaveBeenCalledWith('archive_user_group.close');
  });

  it('closes the modal when Cancel button is clicked', async () => {
    const spy = jest.spyOn(wrapper.vm, 'closeModal');
    const cancelButton = wrapper.findAll('.xpl-button').at(0);
    await cancelButton.trigger('click');
    expect(spy).toHaveBeenCalled();
  });

  it('calls archiveGroup when Archive button is clicked', async () => {
    const spy = jest.spyOn(wrapper.vm, 'archiveGroup').mockResolvedValue();
    const archiveButton = wrapper.findAll('.xpl-button').at(1);
    await archiveButton.trigger('click');
    expect(spy).toHaveBeenCalled();
  });

  it('disables the archive button while archiving', async () => {
    wrapper.setData({ isArchiving: true });
    await nextTick();
    const archiveButton = wrapper.findAll('.xpl-button').at(1);
    expect(archiveButton.element.disabled).toBe(true);
    expect(archiveButton.text()).toBe('Archiving...');
  });

  it('calls API to archive user group and shows success message', async () => {
    await wrapper.vm.archiveGroup();
    await flushPromises();

    expect(authAxios.put).toHaveBeenCalledWith(
      'account-user/user-group/archive/1'
    );
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'User Group Archived',
    });
  });

  it('shows error message when API call fails', async () => {
    const error = {
      response: {
        data: {
          message: 'Error archiving group',
        },
      },
    };
    jest.mocked(authAxios.put).mockRejectedValueOnce(error);

    await wrapper.vm.archiveGroup();
    await flushPromises();

    expect(authAxios.put).toHaveBeenCalledWith(
      'account-user/user-group/archive/1'
    );
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'error',
      message: error,
    });
  });

  it('sets isArchiving to false after successful API call', async () => {
    wrapper.setData({ isArchiving: true });

    await wrapper.vm.archiveGroup();
    await flushPromises();

    expect(wrapper.vm.isArchiving).toBe(false);
  });

  it('sets isArchiving to false after failed API call', async () => {
    const error = { message: 'Error archiving group' };
    jest.mocked(authAxios.put).mockRejectedValueOnce(error);

    wrapper.setData({ isArchiving: true });

    await wrapper.vm.archiveGroup();
    await flushPromises();

    expect(wrapper.vm.isArchiving).toBe(false);
  });

  it('closes the modal after successful archiving', async () => {
    const spy = jest.spyOn(wrapper.vm, 'closeModal');

    await wrapper.vm.archiveGroup();
    await flushPromises();

    expect(spy).toHaveBeenCalled();
  });
});
