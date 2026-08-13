import { mount } from '@vue/test-utils';
import DeleteSegmentModal from '@/components/ContactsV2/DeleteSegmentModal.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import authAxios from '@/api/AuthAxios';
import {
  setupIntegrationsAuthAxiosGet,
  resetIntegrationsAuthAxiosMocks,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('DeleteSegmentModal.vue', () => {
  let wrapper;

  const createWrapper = (props = {}, storeOverrides) => {
    return mount(DeleteSegmentModal, {
      propsData: {
        modelValue: true,
        hasChildAccounts: false,
        isDeleting: false,
        segmentUuid: 'test-segment-123',
        ...props,
      },
      ...createDefaultMocks(storeOverrides || {}),
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  describe('Rendering', () => {
    it('should render modal with correct title and message', () => {
      wrapper = createWrapper();

      expect(
        wrapper.find('[data-testid="delete-segment-modal"]').exists()
      ).toBe(true);
      expect(wrapper.text()).toContain('Deletion Confirmation');
      expect(wrapper.text()).toContain(
        'Are you sure you want to delete this segment'
      );
    });

    it('should render Cancel and Delete buttons', () => {
      wrapper = createWrapper();

      expect(
        wrapper.find('[data-testid="delete-segment-cancel-button"]').exists()
      ).toBe(true);
      expect(
        wrapper.find('[data-testid="delete-segment-confirm-button"]').exists()
      ).toBe(true);
      expect(wrapper.text()).toContain('Cancel');
      expect(wrapper.text()).toContain('Delete');
    });
  });

  describe('Child Accounts Checkbox', () => {
    it('should show child accounts checkbox when hasChildAccounts is true', () => {
      wrapper = createWrapper({ hasChildAccounts: true });

      expect(wrapper.text()).toContain(
        'Delete this segment in synced child accounts'
      );
      expect(
        wrapper.find('[data-test-id="affect-children-input"]').exists()
      ).toBe(true);
    });

    it('should not show child accounts checkbox when hasChildAccounts is false', () => {
      wrapper = createWrapper({ hasChildAccounts: false });

      expect(wrapper.text()).not.toContain(
        'Delete this segment in synced child accounts'
      );
    });
  });

  describe('Button States', () => {
    it('should disable delete button when isDeleting is true', () => {
      wrapper = createWrapper({ isDeleting: true });

      const deleteButton = wrapper.find(
        '[data-testid="delete-segment-confirm-button"]'
      );
      expect(deleteButton.attributes('disabled')).toBeDefined();
      expect(wrapper.text()).toContain('Deleting...');
    });

    it('should disable cancel button when isDeleting is true', () => {
      wrapper = createWrapper({ isDeleting: true });

      const cancelButton = wrapper.find(
        '[data-testid="delete-segment-cancel-button"]'
      );
      expect(cancelButton.attributes('disabled')).toBeDefined();
    });

    it('should disable delete button for HQ users by default', () => {
      wrapper = createWrapper();

      const deleteButton = wrapper.find(
        '[data-testid="delete-segment-confirm-button"]'
      );
      expect(deleteButton.attributes('disabled')).toBeDefined();
    });
  });

  describe('Events', () => {
    it('should emit input event when Cancel button is clicked', async () => {
      wrapper = createWrapper();

      const cancelButton = wrapper.find(
        '[data-testid="delete-segment-cancel-button"]'
      );
      await cancelButton.trigger('click');

      expect(wrapper.emitted().input).toBeDefined();
      expect(wrapper.emitted().input[0]).toEqual([false]);
    });

    it('should emit confirm event when Delete button is clicked', async () => {
      wrapper = createWrapper({}, { getters: { isHQ: false } });

      const deleteButton = wrapper.find(
        '[data-testid="delete-segment-confirm-button"]'
      );
      expect(deleteButton.element.disabled).toBeUndefined();

      await deleteButton.trigger('click');

      expect(wrapper.emitted().confirm).toBeDefined();
      expect(wrapper.emitted().confirm[0][0]).toEqual({
        syncDeletionToChildAccounts: false,
      });
    });
  });

  describe('Props', () => {
    it('should handle segmentUuid prop correctly', () => {
      wrapper = createWrapper({ segmentUuid: 'custom-uuid' });

      expect(
        wrapper.find('[data-testid="delete-segment-modal"]').exists()
      ).toBe(true);
    });

    it('should handle modal visibility based on value prop', () => {
      wrapper = createWrapper({ modelValue: false });

      const modal = wrapper.find('[data-testid="delete-segment-modal"]');
      expect(modal.exists()).toBe(true);
    });
  });

  describe('Segment Usage API (authAxios pattern)', () => {
    it('should fetch segment usage when modal opens for HQ account', async () => {
      setupIntegrationsAuthAxiosGet({
        'v2/segments/check-usage?uuid=segment-uuid-123': {
          has_usage: false,
          segments_usage: [],
        },
      });

      wrapper = createWrapper(
        { modelValue: true, segmentUuid: 'segment-uuid-123' },
        { getters: { isHQ: true } }
      );

      await wrapper.vm.$nextTick();
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(authAxios.get).toHaveBeenCalledWith(
        'v2/segments/check-usage?uuid=segment-uuid-123'
      );
    });

    it('should display segment usage when segments are in use', async () => {
      setupIntegrationsAuthAxiosGet({
        'v2/segments/check-usage?uuid=segment-in-use-123': {
          has_usage: true,
          segments_usage: [
            { uuid: 'seg-1', name: 'Campaign Segment 1' },
            { uuid: 'seg-2', name: 'Campaign Segment 2' },
          ],
        },
      });

      wrapper = createWrapper(
        { modelValue: true, segmentUuid: 'segment-in-use-123' },
        { getters: { isHQ: true } }
      );

      await wrapper.vm.$nextTick();
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(wrapper.vm.segmentUsage).toEqual({
        has_usage: true,
        segments_usage: [
          { uuid: 'seg-1', name: 'Campaign Segment 1' },
          { uuid: 'seg-2', name: 'Campaign Segment 2' },
        ],
      });

      const deleteButton = wrapper.find(
        '[data-testid="delete-segment-confirm-button"]'
      );
      expect(deleteButton.attributes('disabled')).toBeDefined();
    });

    it('should enable delete button when segment has no usage', async () => {
      setupIntegrationsAuthAxiosGet({
        'v2/segments/check-usage?uuid=segment-not-in-use': {
          has_usage: false,
          segments_usage: [],
        },
      });

      wrapper = createWrapper(
        { modelValue: true, segmentUuid: 'segment-not-in-use' },
        { getters: { isHQ: true } }
      );

      await wrapper.vm.$nextTick();
      await new Promise((resolve) => setTimeout(resolve, 50));

      expect(wrapper.vm.segmentUsage).toEqual({
        has_usage: false,
        segments_usage: [],
      });

      const deleteButton = wrapper.find(
        '[data-testid="delete-segment-confirm-button"]'
      );
      expect(deleteButton.attributes('disabled')).toBeUndefined();
    });

    it('should handle API error gracefully', async () => {
      jest.mocked(authAxios.get).mockRejectedValueOnce(new Error('API Error'));

      wrapper = createWrapper(
        { modelValue: true, segmentUuid: 'segment-error' },
        { getters: { isHQ: true } }
      );

      await wrapper.vm.$nextTick();
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(wrapper.vm.segmentUsage).toEqual({
        has_usage: true,
        segments_usage: [],
      });
    });

    it('should not fetch segment usage for non-HQ accounts', async () => {
      wrapper = createWrapper(
        { modelValue: true, segmentUuid: 'segment-uuid-123' },
        { getters: { isHQ: false } }
      );

      await wrapper.vm.$nextTick();

      expect(authAxios.get).not.toHaveBeenCalled();
    });
  });
});
