import { shallowMount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import authAxios from '@/api/AuthAxios';
import NewListGroupModal from '@/components/Contacts/NewListGroupModal.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

describe('NewListGroupModal.vue', () => {
  let wrapper;
  let mocksOpts;

  const createWrapper = () => {
    return shallowMount(NewListGroupModal, {
      propsData: {
        contactListId: 'test-list-id',
      },
      ...mocksOpts,
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosPost({
      'contacts/lists/list-groups': { message: 'Success message' },
    });
    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  describe('Default state', () => {
    it('displays correct header text', () => {
      wrapper = createWrapper();
      expect(wrapper.text()).toContain('New Segment Group');
    });

    it('displays input label', () => {
      wrapper = createWrapper();
      expect(wrapper.text()).toContain('Segment Group Name');
    });

    it('displays Create button', () => {
      wrapper = createWrapper();
      const button = wrapper.find('button[type="submit"]');
      expect(button.text()).toBe('Create');
    });

    it('displays Cancel button', () => {
      wrapper = createWrapper();
      const cancelButton = wrapper.find('button[type="button"]');
      expect(cancelButton.text()).toBe('Cancel');
    });

    it('does not display checkbox when not HQ', () => {
      mocksOpts.mocks.$store.getters.isHQ = false;

      wrapper = createWrapper();
      expect(wrapper.find('#sync_to_all_child_accounts').exists()).toBe(false);
      expect(wrapper.text()).not.toContain('Sync to all Child Accounts');
    });

    it('creates segment group via authAxios when user submits form', async () => {
      wrapper = createWrapper();
      await wrapper.setData({ name: 'Test Group' });

      wrapper.vm.save();
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith(
        'contacts/lists/list-groups',
        {
          name: 'Test Group',
          sync_to_children: false,
        }
      );
      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: 'Success message',
      });
    });
  });

  describe('HQ Account', () => {
    beforeEach(() => {
      mocksOpts.mocks.$store.getters.isHQ = true;
    });

    it('displays checkbox for HQ account', () => {
      wrapper = createWrapper();
      const checkbox = wrapper.find('#sync_to_all_child_accounts');
      expect(checkbox.exists()).toBe(true);
      expect(wrapper.text()).toContain('Sync to all Child Accounts');
    });

    it('checkbox is initially unchecked', () => {
      wrapper = createWrapper();
      const checkbox = wrapper.find('#sync_to_all_child_accounts');
      expect(checkbox.element.checked).toBe(false);
    });

    it('can toggle checkbox value', async () => {
      wrapper = createWrapper();
      const checkbox = wrapper.find('#sync_to_all_child_accounts');

      await checkbox.setChecked(true);
      expect(wrapper.vm.sync_to_children).toBe(true);

      await checkbox.setChecked(false);
      expect(wrapper.vm.sync_to_children).toBe(false);
    });

    it('includes sync_to_children when HQ user checks sync checkbox', async () => {
      wrapper = createWrapper();
      await wrapper.setData({
        name: 'Test Group',
        sync_to_children: true,
      });

      wrapper.vm.save();
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith(
        'contacts/lists/list-groups',
        {
          name: 'Test Group',
          sync_to_children: true,
        }
      );
    });
  });

  describe('Non-HQ Account', () => {
    beforeEach(() => {
      mocksOpts.mocks.$store.getters.isHQ = false;
    });

    it('does not display checkbox for non-HQ account', () => {
      wrapper = createWrapper();
      const checkbox = wrapper.find('#sync_to_all_child_accounts');
      expect(checkbox.exists()).toBe(false);
      expect(wrapper.text()).not.toContain('Sync to all Child Accounts');
    });
  });
});
