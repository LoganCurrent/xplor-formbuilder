import HqSyncTable from '@/components/Forms/Form/HqSyncManager/HqSyncTable.vue';
import { mount } from '@vue/test-utils';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
import flushPromises from 'flush-promises';
import * as api from '@/api';
import { emitHostedWaiverUnblockAfterSync } from '@/utils/hostedWaiverSyncStatus';
const hqSyncTableMocks = () =>
  createDefaultMocks(
    {},
    { $route: { path: 'some-path', query: { tab: 'Access Management' } } }
  );

jest.mock('@/api', () => ({
  HqSyncMgmt: {
    updateChildAccount: jest.fn().mockReturnValue(Promise.resolve()),
    syncChildAccount: jest.fn().mockReturnValue(Promise.resolve()),
  },
}));

jest.mock('@/utils/hostedWaiverSyncStatus', () => ({
  emitHostedWaiverUnblockAfterSync: jest.fn(),
}));
describe('HqSyncTable.vue', () => {
  const propsData = {
    tableData: [
      {
        account_id: 12156,
        account_uuid: '96d1e897-f69e-49d5-8720-483fa8e5a398',
        account_name: 'Xplor Growth-Point Loma',
        status: false,
        access: 'NO_ACCESS',
        form_id: null,
        form_uuid: null,
        form_name: null,
        created_at: null,
        updated_at: null,
        settings: null,
        integrations: [
          {
            attributes: {
              credit_id: 1,
              credit_name: 'test',
            },
            id: 1,
            webhook_id: 1,
          },
        ],
      },
    ],
    formId: 1234,
    rowSelectModel: {},
    refreshCallback: jest.fn(),
    isWaiver: false,
  };

  afterEach(() => jest.clearAllMocks());

  it('unblocks hosted waiver after a successful child sync when not already synced', async () => {
    const unsyncedAccount = {
      account_id: 12157,
      account_name: 'Xplor Growth-Unsynced',
      form_uuid: null,
      status: false,
      access: 'NO_ACCESS',
      integrations: [],
    };

    const wrapper = mount(HqSyncTable, {
      ...hqSyncTableMocks(),
      propsData: {
        ...propsData,
        tableData: [unsyncedAccount],
        hasSyncedChildren: false,
      },
    });

    await nextTick();

    const toggle = wrapper.findComponent({ name: 'XplToggle' });
    await toggle.vm.$emit('change', true);
    await flushPromises();

    expect(api.HqSyncMgmt.syncChildAccount).toHaveBeenCalledWith(
      propsData.formId,
      unsyncedAccount.account_id
    );
    expect(emitHostedWaiverUnblockAfterSync).toHaveBeenCalled();
    expect(propsData.refreshCallback).toHaveBeenCalled();
  });

  it('does not unblock hosted waiver when child accounts are already synced', async () => {
    const unsyncedAccount = {
      account_id: 12157,
      account_name: 'Xplor Growth-Unsynced',
      form_uuid: null,
      status: false,
      access: 'NO_ACCESS',
      integrations: [],
    };

    const wrapper = mount(HqSyncTable, {
      ...hqSyncTableMocks(),
      propsData: {
        ...propsData,
        tableData: [unsyncedAccount],
        hasSyncedChildren: true,
      },
    });

    await nextTick();

    const toggle = wrapper.findComponent({ name: 'XplToggle' });
    await toggle.vm.$emit('change', true);
    await flushPromises();

    expect(api.HqSyncMgmt.syncChildAccount).toHaveBeenCalled();
    expect(emitHostedWaiverUnblockAfterSync).not.toHaveBeenCalled();
  });

  it('Renders properly from default state', async () => {
    const mocks = hqSyncTableMocks();
    const wrapper = mount(HqSyncTable, {
      propsData,
      ...mocks,
    });
    await nextTick();

    expect(wrapper.exists()).toBeTruthy();
    expect(wrapper.find('.incentive-column').exists()).toBe(true);
  });

  describe('Account Name Click Functionality', () => {
    it('emits switch-account event when clicking synced account name', async () => {
      const syncedAccount = {
        account_id: 12156,
        account_name: 'Xplor Growth-Test',
        form_uuid: 'test-form-uuid-123',
        status: true,
        access: 'STANDARD',
        integrations: [],
        updated_at: '2024-11-22T09:09:11.680Z',
        created_at: '2024-11-22T09:08:30.029Z',
      };

      const propsDataWithSynced = {
        ...propsData,
        tableData: [syncedAccount],
      };

      const wrapper = mount(HqSyncTable, {
        ...hqSyncTableMocks(),
        propsData: propsDataWithSynced,
      });

      await nextTick();

      const clickableName = wrapper.find('.clickable-name');
      expect(clickableName.exists()).toBe(true);

      await clickableName.trigger('click');
      expect(wrapper.emitted('switch-account')).toBeTruthy();
      expect(wrapper.emitted('switch-account')[0][0]).toEqual({
        accountId: syncedAccount.account_id,
        formUuid: syncedAccount.form_uuid,
      });
    });

    it('does not make name clickable for unsynced accounts', async () => {
      const unsyncedAccount = {
        account_id: 12157,
        account_name: 'Xplor Growth-Unsynced',
        form_uuid: null,
        status: false,
        access: 'NO_ACCESS',
        integrations: [],
      };

      const propsDataWithUnsynced = {
        ...propsData,
        tableData: [unsyncedAccount],
      };

      const wrapper = mount(HqSyncTable, {
        ...hqSyncTableMocks(),
        propsData: propsDataWithUnsynced,
      });

      await nextTick();

      const clickableName = wrapper.find('.clickable-name');
      expect(clickableName.exists()).toBe(false);
    });
  });

  describe('Publish Toggle Tooltip', () => {
    it('shows tooltip with correct text when waiver is not synced', async () => {
      const unsyncedAccount = {
        account_id: 12157,
        account_name: 'Unsynced Account',
        form_uuid: null,
        status: false,
        access: 'NO_ACCESS',
        integrations: [],
        deleted_at: null,
      };

      const propsDataWithUnsynced = {
        ...propsData,
        tableData: [unsyncedAccount],
        isWaiver: true,
      };

      const wrapper = mount(HqSyncTable, {
        ...hqSyncTableMocks(),
        propsData: propsDataWithUnsynced,
      });

      await nextTick();

      const tooltip = wrapper.findComponent({ name: 'ApolloTooltip' });
      expect(tooltip.exists()).toBe(true);
      expect(tooltip.props('text')).toBe(
        'You need to sync this waiver to the account first.'
      );
    });

    it('shows tooltip with correct text when waiver is archived', async () => {
      const archivedAccount = {
        account_id: 12158,
        account_name: 'Archived Account',
        form_uuid: 'test-form-uuid-456',
        status: false,
        access: 'STANDARD',
        integrations: [],
        deleted_at: '2024-11-22T09:09:11.680Z',
        updated_at: '2024-11-22T09:09:11.680Z',
        created_at: '2024-11-22T09:08:30.029Z',
        settings: {
          subdomain: 'test',
          vanity: 'test',
        },
      };

      const propsDataWithArchived = {
        ...propsData,
        tableData: [archivedAccount],
        isWaiver: true,
      };

      const wrapper = mount(HqSyncTable, {
        ...hqSyncTableMocks(),
        propsData: propsDataWithArchived,
      });

      await nextTick();

      const tooltip = wrapper.findComponent({ name: 'ApolloTooltip' });
      expect(tooltip.exists()).toBe(true);
      expect(tooltip.props('text')).toBe('This waiver is archived.');
    });
  });
});
