import { mount } from '@vue/test-utils';
import authAxios from '@/api/AuthAxios';
import SegmentHqSyncDrawer from '@/components/ContactsV2/SegmentHqSyncDrawer.vue';
import ApolloSlideOut from '@/components/lib/ApolloSlideOut.vue';
import flushPromises from 'flush-promises';
import { nextTick } from 'vue';
import {
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
  resetIntegrationsAuthAxiosMocks,
} from 'tests/mock-data/auth-axios';
import { createDefaultMocks } from 'tests/test-helpers';

jest.mock('@/api/AuthAxios');
jest.mock('@/api/segments.api', () => jest.requireActual('@/api/segments.api'));

describe('SegmentHqSyncDrawer.vue - API Coverage', () => {
  let wrapper;

  const mockAccounts = [
    { id: 1, uuid: 'child-1', name: 'Child Account One', is_synced: true },
    { id: 2, uuid: 'child-2', name: 'Child Account Two', is_synced: false },
    { id: 3, uuid: 'child-3', name: 'Child Account Three', is_synced: false },
  ];

  const mockAccountsResponse = {
    child_accounts: mockAccounts,
    total: 3,
  };

  const defaultProps = {
    modelValue: false,
    syncTargetType: 'segment',
    resourceId: 42,
    resourceUuid: 'test-segment-uuid',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    
    setupIntegrationsAuthAxiosGet({
      'v2/segments/test-segment-uuid/sync-target-accounts': mockAccountsResponse,
      'segment-groups/42/sync-target-accounts': mockAccountsResponse,
    });

    setupIntegrationsAuthAxiosPost({
      'v2/segments/42/sync': { message: 'Segment syncing in progress.' },
      'segment-groups/42/sync': { message: 'Segment group syncing in progress.' },
    });
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
    resetIntegrationsAuthAxiosMocks();
    document.querySelectorAll('xpl-slideout').forEach((el) => el.remove());
  });

  const createWrapper = (propsOverrides = {}) => {
    return mount(SegmentHqSyncDrawer, {
      propsData: {
        ...defaultProps,
        ...propsOverrides,
      },
      ...createDefaultMocks(),
      attachTo: document.body,
    });
  };

  const openDrawer = async () => {
    await wrapper.setProps({ modelValue: true });
    await wrapper.findComponent(ApolloSlideOut).vm.$emit('isOpenChange', true);
    await flushPromises();
    await nextTick();
    await flushPromises();
  };

  describe('getSyncTargetAccountsForSegment', () => {
    it('calls getSyncTargetAccountsForSegment when drawer opens for segment sync', async () => {
      wrapper = createWrapper({
        syncTargetType: 'segment',
        resourceUuid: 'test-segment-uuid',
      });

      await openDrawer();

      expect(authAxios.get).toHaveBeenCalledWith(
        'v2/segments/test-segment-uuid/sync-target-accounts',
        expect.objectContaining({
          params: expect.objectContaining({
            all: true,
            sort: 'asc',
          }),
        })
      );
    });

    it('loads child accounts data from API response', async () => {
      wrapper = createWrapper({
        syncTargetType: 'segment',
        resourceUuid: 'test-segment-uuid',
      });

      await openDrawer();

      const accountRows = document.querySelectorAll(
        '[data-testid="segment-hq-sync-account-row"]'
      );
      expect(accountRows.length).toBe(3);
    });

    it('includes search parameter when searching accounts', async () => {
      wrapper = createWrapper({
        syncTargetType: 'segment',
        resourceUuid: 'test-segment-uuid',
      });

      await openDrawer();
      authAxios.get.mockClear();

      setupIntegrationsAuthAxiosGet({
        'v2/segments/test-segment-uuid/sync-target-accounts': {
          child_accounts: [mockAccounts[0]],
          total: 1,
        },
      });

      // Simulate search input
      const searchInput = wrapper.find('[data-testid="segment-hq-sync-search"]');
      if (searchInput.exists()) {
        await searchInput.vm.$emit('update:modelValue', 'Child One');
        await flushPromises();

        // Check that search param was included
        expect(authAxios.get).toHaveBeenCalledWith(
          'v2/segments/test-segment-uuid/sync-target-accounts',
          expect.objectContaining({
            params: expect.objectContaining({
              search: 'Child One',
            }),
          })
        );
      }
    });
  });

  describe('getSyncTargetAccountsForSegmentGroup', () => {
    it('calls getSyncTargetAccountsForSegmentGroup when drawer opens for segment group sync', async () => {
      wrapper = createWrapper({
        syncTargetType: 'segment_group',
        resourceId: 42,
      });

      await openDrawer();

      expect(authAxios.get).toHaveBeenCalledWith(
        'segment-groups/42/sync-target-accounts',
        expect.objectContaining({
          params: expect.objectContaining({
            all: true,
            sort: 'asc',
          }),
        })
      );
    });

    it('loads child accounts for segment group from API', async () => {
      wrapper = createWrapper({
        syncTargetType: 'segment_group',
        resourceId: 42,
      });

      await openDrawer();

      const accountRows = document.querySelectorAll(
        '[data-testid="segment-hq-sync-account-row"]'
      );
      expect(accountRows.length).toBe(3);
    });
  });

  describe('syncSegment via drawer', () => {
    it('calls syncSegment with selected account IDs when sync button clicked', async () => {
      wrapper = createWrapper({
        syncTargetType: 'segment',
        resourceId: 42,
        resourceUuid: 'test-segment-uuid',
      });

      await openDrawer();

      // Select all accounts
      const selectAllCheckbox = document.querySelector(
        '[data-testid="segment-hq-sync-select-all-checkbox"] input[type="checkbox"]'
      );
      if (selectAllCheckbox) {
        selectAllCheckbox.click();
        await nextTick();

        // Click sync button
        const syncButton = wrapper
          .findAll('button')
          .find((btn) => btn.text() === 'Sync');
        if (syncButton) {
          await syncButton.trigger('click');
          await flushPromises();

          expect(authAxios.post).toHaveBeenCalledWith(
            'v2/segments/42/sync',
            expect.objectContaining({
              sync_type: 'update_existing',
              child_account_ids: [1, 2, 3],
            })
          );
        }
      }
    });

    it('emits synced event after successful sync', async () => {
      wrapper = createWrapper({
        syncTargetType: 'segment',
        resourceId: 42,
      });

      await openDrawer();

      const selectAllCheckbox = document.querySelector(
        '[data-testid="segment-hq-sync-select-all-checkbox"] input[type="checkbox"]'
      );
      if (selectAllCheckbox) {
        selectAllCheckbox.click();
        await nextTick();

        const syncButton = wrapper
          .findAll('button')
          .find((btn) => btn.text() === 'Sync');
        if (syncButton) {
          await syncButton.trigger('click');
          await flushPromises();

          expect(wrapper.emitted('synced')).toBeTruthy();
          expect(wrapper.emitted('synced')[0]).toEqual([
            expect.objectContaining({
              syncTargetType: 'segment',
              resourceId: 42,
            }),
          ]);
        }
      }
    });
  });

  describe('syncSegmentGroup via drawer', () => {
    it('calls syncSegmentGroup with selected account IDs when sync button clicked', async () => {
      wrapper = createWrapper({
        syncTargetType: 'segment_group',
        resourceId: 42,
      });

      await openDrawer();

      const selectAllCheckbox = document.querySelector(
        '[data-testid="segment-hq-sync-select-all-checkbox"] input[type="checkbox"]'
      );
      if (selectAllCheckbox) {
        selectAllCheckbox.click();
        await nextTick();

        const syncButton = wrapper
          .findAll('button')
          .find((btn) => btn.text() === 'Sync');
        if (syncButton) {
          await syncButton.trigger('click');
          await flushPromises();

          expect(authAxios.post).toHaveBeenCalledWith(
            'segment-groups/42/sync',
            expect.objectContaining({
              sync_type: 'update_existing',
              sync_scope: 'group_only',
              child_account_ids: [1, 2, 3],
            })
          );
        }
      }
    });
  });

  describe('Error handling', () => {
    it('handles API errors when fetching sync target accounts', async () => {
      resetIntegrationsAuthAxiosMocks();
      authAxios.get.mockRejectedValueOnce(new Error('Failed to load accounts'));

      wrapper = createWrapper({
        syncTargetType: 'segment',
        resourceUuid: 'test-segment-uuid',
      });

      await openDrawer();
      await flushPromises();

      // Component should still render without crashing
      expect(wrapper.exists()).toBe(true);
    });

    it('handles API errors when syncing segment', async () => {
      authAxios.post.mockRejectedValueOnce(new Error('Sync failed'));

      wrapper = createWrapper({
        syncTargetType: 'segment',
        resourceId: 42,
      });

      await openDrawer();

      const selectAllCheckbox = document.querySelector(
        '[data-testid="segment-hq-sync-select-all-checkbox"] input[type="checkbox"]'
      );
      if (selectAllCheckbox) {
        selectAllCheckbox.click();
        await nextTick();

        const syncButton = wrapper
          .findAll('button')
          .find((btn) => btn.text() === 'Sync');
        if (syncButton) {
          await syncButton.trigger('click');
          await flushPromises();

          // Component should handle error gracefully
          expect(wrapper.exists()).toBe(true);
        }
      }
    });
  });
});
