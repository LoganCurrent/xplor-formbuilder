jest.mock('@/api/segments.api', () => ({
  getSyncTargetAccountsForSegment: jest.fn(),
  getSyncTargetAccountsForSegmentGroup: jest.fn(),
  syncSegment: jest.fn(),
  syncSegmentGroup: jest.fn(),
}));

import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import {
  getSyncTargetAccountsForSegment,
  getSyncTargetAccountsForSegmentGroup,
  syncSegment,
} from '@/api/segments.api';
import SegmentHqSyncDrawer from '@/components/ContactsV2/SegmentHqSyncDrawer.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import ApolloCheckbox from '@/components/lib/ApolloCheckbox.vue';
import ApolloSlideOut from '@/components/lib/ApolloSlideOut.vue';
import XplSearch from '@/components/lib/XplSearch.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';

describe('SegmentHqSyncDrawer.vue', () => {
  let wrapper;

  const defaultProps = {
    modelValue: false,
    syncTargetType: 'segment',
    resourceId: 42,
    resourceUuid: 'segment-uuid-123',
  };

  const allAccounts = [
    { id: 1, uuid: 'child-1', name: 'Child One', is_synced: true },
    { id: 2, uuid: 'child-2', name: 'Child Two', is_synced: false },
    { id: 3, uuid: 'child-3', name: 'Child Three', is_synced: false },
  ];

  const allAccountsResponse = {
    child_accounts: allAccounts,
    total: 3,
  };

  const mockSyncTargetAccounts = () =>
    Promise.resolve(allAccountsResponse);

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

  const accountRows = () =>
    document.querySelectorAll('[data-testid="segment-hq-sync-account-row"]');

  const openDrawer = async ({ emitSlideOutChange = true } = {}) => {
    await wrapper.setProps({ modelValue: true });
    if (emitSlideOutChange) {
      await wrapper.findComponent(ApolloSlideOut).vm.$emit('isOpenChange', true);
    }
    await flushPromises();
    await nextTick();
    await flushPromises();
  };

  const syncSubmitButton = () =>
    wrapper
      .findAllComponents(ApolloButton)
      .find((button) => button.text() === 'Sync');

  const cancelButton = () =>
    wrapper
      .findAllComponents(ApolloButton)
      .find((button) => button.text() === 'Cancel');

  const searchComponent = () => wrapper.findComponent(XplSearch);

  const selectAllAccounts = async () => {
    const checkbox = document.querySelector(
      '[data-testid="segment-hq-sync-select-all-checkbox"] input[type="checkbox"]'
    );
    checkbox.click();
    await nextTick();
  };

  const selectAllCheckboxLabel = () => {
    const checkbox = document.querySelector(
      '[data-testid="segment-hq-sync-select-all-checkbox"]'
    );
    return checkbox?.textContent?.trim() ?? '';
  };

  const selectAccountAtIndex = async (index) => {
    const checkbox = accountRows()[index].querySelector(
      'input[type="checkbox"]'
    );
    checkbox.click();
    await nextTick();
  };

  beforeEach(() => {
    jest.clearAllMocks();
    getSyncTargetAccountsForSegment.mockImplementation(mockSyncTargetAccounts);
    getSyncTargetAccountsForSegmentGroup.mockImplementation(
      mockSyncTargetAccounts
    );
    syncSegment.mockResolvedValue({
      message: 'Segment syncing in progress.',
    });
  });

  afterEach(() => {
    document.querySelectorAll('xpl-slideout').forEach((el) => el.remove());
    wrapper?.unmount();
    jest.useRealTimers();
  });

  it.each([
    [
      'segment',
      { syncTargetType: 'segment' },
      'Sync segment to child accounts',
    ],
    [
      'segment group',
      {
        syncTargetType: 'segment_group',
        resourceId: 7,
        syncScope: 'group_only',
      },
      'Sync segment group to child accounts',
    ],
    [
      'segment group with segments',
      {
        syncTargetType: 'segment_group',
        resourceId: 7,
        syncScope: 'group_with_segments',
      },
      'Sync segment group with segments to child accounts',
    ],
  ])('shows the drawer title for %s', async (_, propsOverrides, expectedTitle) => {
    wrapper = createWrapper(propsOverrides);
    await openDrawer();

    expect(document.body.textContent).toContain(expectedTitle);
  });

  it('loads all accounts when opened via modelValue without slideout event', async () => {
    wrapper = createWrapper();
    await openDrawer({ emitSlideOutChange: false });

    expect(getSyncTargetAccountsForSegment).toHaveBeenCalledWith(
      'segment-uuid-123',
      expect.objectContaining({ all: true, search: '', sort: 'asc' })
    );
    expect(accountRows()).toHaveLength(3);
    expect(
      document.querySelector('[data-testid="segment-hq-sync-empty"]')
    ).toBeNull();
  });

  it('reloads accounts when sync target props change while open', async () => {
    wrapper = createWrapper();
    await openDrawer();

    getSyncTargetAccountsForSegment.mockClear();

    await wrapper.setProps({
      resourceId: 99,
      resourceUuid: 'segment-uuid-456',
    });
    await flushPromises();
    await nextTick();
    await flushPromises();

    expect(getSyncTargetAccountsForSegment).toHaveBeenCalledWith(
      'segment-uuid-456',
      expect.objectContaining({ all: true, search: '' })
    );
  });

  it('closes immediately when Cancel is clicked during initialization', async () => {
    let resolveFetch;
    const fetchPromise = new Promise((resolve) => {
      resolveFetch = resolve;
    });

    getSyncTargetAccountsForSegment.mockReturnValue(fetchPromise);

    wrapper = createWrapper();
    await wrapper.setProps({ modelValue: true });
    await flushPromises();

    await cancelButton().trigger('click');

    expect(wrapper.emitted('update:modelValue')).toContainEqual([false]);

    resolveFetch(allAccountsResponse);
    await flushPromises();
    await nextTick();
  });

  it('closes when the slideout emits a close event during initialization', async () => {
    let resolveFetch;
    const fetchPromise = new Promise((resolve) => {
      resolveFetch = resolve;
    });

    getSyncTargetAccountsForSegment.mockReturnValue(fetchPromise);

    wrapper = createWrapper();
    await wrapper.setProps({ modelValue: true });
    await flushPromises();

    await wrapper
      .findComponent(ApolloSlideOut)
      .vm.$emit('isOpenChange', false);

    expect(wrapper.emitted('update:modelValue')).toContainEqual([false]);

    resolveFetch(allAccountsResponse);
    await flushPromises();
    await nextTick();
  });

  it('leaves all children unselected by default when the drawer opens', async () => {
    wrapper = createWrapper();
    await openDrawer();

    expect(getSyncTargetAccountsForSegment).toHaveBeenCalledWith(
      'segment-uuid-123',
      expect.objectContaining({ all: true, search: '', sort: 'asc' })
    );

    const rows = accountRows();
    expect(rows).toHaveLength(3);
    rows.forEach((row) => {
      const checkbox = row.querySelector('input[type="checkbox"]');
      expect(checkbox.checked).toBe(false);
    });

    expect(syncSubmitButton().props('disabled')).toBe(true);
    expect(
      document.querySelector('[data-testid="segment-hq-sync-synced-indicator"]')
    ).not.toBeNull();
  });

  it('shows segment synced badge tooltip when syncing a segment', async () => {
    wrapper = createWrapper();
    await openDrawer();

    const tooltip = wrapper.findComponent({ name: 'ApolloTooltip' });
    expect(tooltip.exists()).toBe(true);
    expect(tooltip.props('text')).toBe(
      'This segment is synced to the child account'
    );
  });

  it('shows segment group synced badge tooltip when syncing a segment group', async () => {
    wrapper = createWrapper({
      syncTargetType: 'segment_group',
      resourceId: 7,
      syncScope: 'group_only',
    });
    await openDrawer();

    const tooltip = wrapper.findComponent({ name: 'ApolloTooltip' });
    expect(tooltip.exists()).toBe(true);
    expect(tooltip.props('text')).toBe(
      'This segment group is synced to the child account'
    );
  });

  it('disables Sync when no children are selected', async () => {
    wrapper = createWrapper();
    await openDrawer();

    expect(syncSubmitButton().props('disabled')).toBe(true);
  });

  it('disables Sync while accounts are loading', async () => {
    let resolveFetch;
    const fetchPromise = new Promise((resolve) => {
      resolveFetch = resolve;
    });

    getSyncTargetAccountsForSegment.mockReturnValue(fetchPromise);

    wrapper = createWrapper();
    await wrapper.setProps({ modelValue: true });
    await flushPromises();

    expect(syncSubmitButton().props('disabled')).toBe(true);
    expect(searchComponent().props('disabled')).toBe(true);

    resolveFetch(allAccountsResponse);
    await flushPromises();
    await nextTick();
    await flushPromises();

    expect(syncSubmitButton().props('disabled')).toBe(true);
    expect(searchComponent().props('disabled')).toBe(false);
  });

  it('refetches accounts when search changes after debounce', async () => {
    jest.useFakeTimers();
    wrapper = createWrapper();
    await openDrawer();

    getSyncTargetAccountsForSegment.mockClear();

    const search = wrapper.findComponent(XplSearch);
    await search.vm.$emit('update:modelValue', 'Child One');

    jest.advanceTimersByTime(300);
    await flushPromises();
    await nextTick();

    expect(getSyncTargetAccountsForSegment).toHaveBeenCalledWith(
      'segment-uuid-123',
      expect.objectContaining({ all: true, search: 'Child One' })
    );
  });

  it('clears account rows when a fetch fails after a successful load', async () => {
    jest.useFakeTimers();
    wrapper = createWrapper();
    await openDrawer();

    expect(accountRows()).toHaveLength(3);

    getSyncTargetAccountsForSegment.mockRejectedValueOnce(
      new Error('Failed to load accounts')
    );

    const search = wrapper.findComponent(XplSearch);
    await search.vm.$emit('update:modelValue', 'Child One');
    jest.advanceTimersByTime(300);
    await flushPromises();
    await nextTick();

    expect(accountRows()).toHaveLength(0);
  });

  it('does not emit synced when the drawer closes before sync completes', async () => {
    let resolveSync;
    const syncPromise = new Promise((resolve) => {
      resolveSync = resolve;
    });
    syncSegment.mockReturnValue(syncPromise);

    wrapper = createWrapper();
    await openDrawer();
    await selectAllAccounts();

    const syncClick = syncSubmitButton().trigger('click');
    await flushPromises();

    await wrapper.setProps({ modelValue: false });
    await flushPromises();

    resolveSync({ message: 'Segment syncing in progress.' });
    await syncClick;
    await flushPromises();
    await nextTick();

    expect(syncSegment).toHaveBeenCalled();
    expect(wrapper.emitted('synced')).toBeUndefined();
  });

  it('disables dismiss controls while sync is submitting', async () => {
    let resolveSync;
    const syncPromise = new Promise((resolve) => {
      resolveSync = resolve;
    });
    syncSegment.mockReturnValue(syncPromise);

    wrapper = createWrapper();
    await openDrawer();
    await selectAllAccounts();

    await syncSubmitButton().trigger('click');
    await flushPromises();

    expect(cancelButton().props('disabled')).toBe(true);
    expect(wrapper.findComponent(ApolloSlideOut).props('slideoutClass')).toBe(
      'segment-hq-sync-drawer'
    );
    expect(wrapper.findComponent(ApolloSlideOut).props('backdrop')).toBe(true);
    expect(syncSubmitButton().props('loading')).toBe(true);
    expect(syncSubmitButton().props('disabled')).toBe(false);
    expect(
      wrapper
        .findAllComponents(ApolloCheckbox)
        .every((checkbox) => checkbox.props('disabled'))
    ).toBe(true);

    const emittedBefore = wrapper.emitted('update:modelValue')?.length ?? 0;
    await wrapper
      .findComponent(ApolloSlideOut)
      .vm.$emit('isOpenChange', false);
    const closeEmits =
      wrapper.emitted('update:modelValue')?.slice(emittedBefore) ?? [];
    expect(closeEmits).not.toContainEqual([false]);

    resolveSync({ message: 'Segment syncing in progress.' });
    await flushPromises();
    await nextTick();
  });

  it('keeps drawer open while sync request is in progress', async () => {
    let resolveSync;
    const syncPromise = new Promise((resolve) => {
      resolveSync = resolve;
    });
    syncSegment.mockReturnValue(syncPromise);

    wrapper = createWrapper();
    await openDrawer();
    await selectAllAccounts();

    const syncClick = syncSubmitButton().trigger('click');
    await flushPromises();

    expect(wrapper.props('modelValue')).toBe(true);
    expect(syncSubmitButton().props('loading')).toBe(true);
    expect(wrapper.emitted('synced')).toBeUndefined();

    resolveSync({ message: 'Segment syncing in progress.' });
    await syncClick;
    await flushPromises();
    await nextTick();

    expect(wrapper.emitted('synced')).toBeDefined();
    expect(wrapper.emitted('update:modelValue')).toContainEqual([false]);
  });

  it('does not refetch accounts from a pending search debounce during sync', async () => {
    let resolveSync;
    const syncPromise = new Promise((resolve) => {
      resolveSync = resolve;
    });
    syncSegment.mockReturnValue(syncPromise);

    wrapper = createWrapper();
    await openDrawer();
    await selectAllAccounts();

    jest.useFakeTimers();

    getSyncTargetAccountsForSegment.mockClear();

    const search = wrapper.findComponent(XplSearch);
    await search.vm.$emit('update:modelValue', 'Child One');

    const syncClick = syncSubmitButton().trigger('click');
    await nextTick();

    expect(wrapper.props('modelValue')).toBe(true);
    expect(syncSubmitButton().props('loading')).toBe(true);

    jest.advanceTimersByTime(300);
    await flushPromises();

    expect(getSyncTargetAccountsForSegment).not.toHaveBeenCalled();

    resolveSync({ message: 'Segment syncing in progress.' });
    await syncClick;
    await flushPromises();
    jest.useRealTimers();
  });

  it('refetches accounts after sync fails when search changed before submit', async () => {
    syncSegment.mockRejectedValue(new Error('sync failed'));

    wrapper = createWrapper();
    await openDrawer({ emitSlideOutChange: false });
    await selectAllAccounts();

    jest.useFakeTimers();

    getSyncTargetAccountsForSegment.mockClear();

    const search = wrapper.findComponent(XplSearch);
    await search.vm.$emit('update:modelValue', 'Child One');

    await syncSubmitButton().trigger('click');
    await flushPromises();
    await nextTick();

    expect(wrapper.props('modelValue')).toBe(true);
    expect(getSyncTargetAccountsForSegment).toHaveBeenCalledWith(
      'segment-uuid-123',
      expect.objectContaining({ all: true, search: 'Child One' })
    );

    jest.useRealTimers();
  });

  it('submits sync, emits synced, and closes the drawer', async () => {
    wrapper = createWrapper();
    await openDrawer();
    await selectAllAccounts();

    await syncSubmitButton().trigger('click');
    await flushPromises();
    await nextTick();

    expect(syncSegment).toHaveBeenCalledWith(42, 'update_existing', [1, 2, 3]);
    expect(wrapper.emitted('synced')).toEqual([
      [
        {
          response: { message: 'Segment syncing in progress.' },
          syncTargetType: 'segment',
          resourceId: 42,
        },
      ],
    ]);
    expect(wrapper.emitted('update:modelValue')).toContainEqual([false]);
  });

  describe('select all button label', () => {
    it('shows "Select all" when no visible accounts are selected', async () => {
      wrapper = createWrapper();
      await openDrawer();

      expect(selectAllCheckboxLabel()).toBe('Select all');
    });

    it('shows "Select all" when only some visible accounts are selected', async () => {
      wrapper = createWrapper();
      await openDrawer();
      await selectAccountAtIndex(0);

      expect(selectAllCheckboxLabel()).toBe('Select all');
    });

    it('shows "Deselect all" when all visible accounts are selected', async () => {
      wrapper = createWrapper();
      await openDrawer();
      await selectAllAccounts();

      expect(selectAllCheckboxLabel()).toBe('Deselect all');
    });

    it('updates the label based on the current search results', async () => {
      const filteredAccounts = [allAccounts[0], allAccounts[1]];

      getSyncTargetAccountsForSegment.mockImplementation((_, params) => {
        if (params?.search === 'Child One') {
          return Promise.resolve({
            child_accounts: filteredAccounts,
            total: 2,
          });
        }

        if (params?.search === 'Three') {
          return Promise.resolve({
            child_accounts: [allAccounts[2]],
            total: 1,
          });
        }

        return Promise.resolve(allAccountsResponse);
      });

      wrapper = createWrapper();
      await openDrawer();

      expect(selectAllCheckboxLabel()).toBe('Select all');

      jest.useFakeTimers();

      const search = wrapper.findComponent(XplSearch);
      await search.vm.$emit('update:modelValue', 'Child One');
      jest.advanceTimersByTime(300);
      await flushPromises();
      await nextTick();
      await flushPromises();

      expect(accountRows()).toHaveLength(2);
      expect(selectAllCheckboxLabel()).toBe('Select all');

      await selectAllAccounts();
      expect(selectAllCheckboxLabel()).toBe('Deselect all');

      await search.vm.$emit('update:modelValue', 'Three');
      jest.advanceTimersByTime(300);
      await flushPromises();
      await nextTick();
      await flushPromises();

      expect(accountRows()).toHaveLength(1);
      expect(selectAllCheckboxLabel()).toBe('Select all');

      jest.useRealTimers();
    });
  });
});
