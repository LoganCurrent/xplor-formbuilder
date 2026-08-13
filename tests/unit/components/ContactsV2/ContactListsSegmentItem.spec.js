import { mount } from '@vue/test-utils';
import authAxios from '@/api/AuthAxios';
import ContactListsSegmentItem from '@/components/ContactsV2/ContactListsSegmentItem.vue';
import EventBus from '@/event-bus';
import store from '@/store';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  createAuthAxiosResponse,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';
jest.mock('moment', () => {
  const moment = jest.fn(() => ({
    format: jest.fn(() => 'January 01, 2023'),
    isSame: jest.fn(() => false),
    utc: jest.fn(() => ({
      tz: jest.fn(() => ({
        format: jest.fn(() => 'January 01, 2023'),
        isSame: jest.fn(() => false),
      })),
    })),
  }));

  moment.utc = jest.fn(() => ({
    tz: jest.fn(() => ({
      format: jest.fn(() => 'January 01, 2023'),
      isSame: jest.fn(() => false),
    })),
  }));

  return moment;
});

jest.mock('moment-timezone', () => ({}));

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

jest.mock('@/event-bus', () => {
  const handlers = {};
  return {
    $on: jest.fn((event, handler) => {
      handlers[event] = handler;
    }),
    $off: jest.fn((event) => {
      delete handlers[event];
    }),
    $emit: jest.fn((event, payload) => {
      if (handlers[event]) {
        handlers[event](payload);
      }
    }),
  };
});

jest.mock('@/store', () => ({
  __esModule: true,
  default: {
    getters: {
      currentTimezone: 'America/New_York',
      featureFlags: {
        selectiveHqSegmentSync: false,
      },
    },
  },
}));
const mockProps = {
  list: {
    id: 1,
    name: 'Test Segment',
    description: 'Test Description',
    created_at: '2023-01-01',
    updated_at: '2023-01-01',
    smart: true,
    subscribed: 100,
    all: 150,
    number_of_synced_child_segments: 2,
  },
  deleteSegment: jest.fn(),
  handleSegmentSync: jest.fn(),
  handleMoveToSegmentGroup: jest.fn(),
  openModal: jest.fn(),
};

const createWrapper = (propsOverrides = {}, mocksOverrides = {}) => {
  const defaultProps = {
    list: {
      id: 1,
      name: 'Test Segment',
      description: 'Test Description',
      created_at: '2023-01-01',
      updated_at: '2023-01-01',
      smart: true,
      subscribed: 100,
      all: 150,
      number_of_synced_child_segments: 2,
    },
    deleteSegment: jest.fn(),
    handleSegmentSync: jest.fn(),
    handleMoveToSegmentGroup: jest.fn(),
    openModal: jest.fn(),
  };

  return mount(ContactListsSegmentItem, {
    props: { ...defaultProps, ...propsOverrides },
    ...createDefaultMocks(mocksOverrides),
  });
};

describe('ContactListsSegmentItem.vue Sync Progress Badge', () => {
  let wrapper;

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'v2/segments/1/sync-segment-in-progress': { count: 0 },
    });
    store.getters.featureFlags.selectiveHqSegmentSync = false;
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    if (wrapper) {
      wrapper.unmount();
    }
  });

  it('shows sync progress badge with correct values when segment sync is in progress', async () => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'v2/segments/1/sync-segment-in-progress': {
        count: 1,
        synced_accounts: 1,
        total_accounts: 3,
        percentage: 33,
      },
    });

    wrapper = createWrapper({ isGroupSyncing: false });
    await nextTick();

    // Trigger the watcher by changing isGroupSyncing from false to true
    await wrapper.setProps({ isGroupSyncing: true });
    await flushPromises();
    await nextTick();

    const syncBadge = wrapper.find('[data-testid="synced-segments-badge"]');
    expect(syncBadge.exists()).toBe(true);
    expect(syncBadge.attributes('variant')).toBe('warning');

    const badgeText = syncBadge.text().replace(/\s+/g, ' ');
    expect(badgeText).toContain(
      'Sync in Progress - 1 of 3 Child Accounts Complete'
    );
  });

  it('shows synced badge with correct values when segment sync is complete', async () => {
    wrapper = createWrapper();
    await nextTick();

    const syncBadge = wrapper.find('[data-testid="synced-segments-badge"]');
    expect(syncBadge.exists()).toBe(true);
    expect(syncBadge.attributes('variant')).toBe('inactive');

    const badgeText = syncBadge.text().replace(/\s+/g, ' ');
    expect(badgeText).toContain('Synced to 2 Child Accounts');
  });

  it('does not show sync badge when segment has no synced child segments and not syncing', async () => {
    wrapper = createWrapper({
      list: {
        ...mockProps.list,
        number_of_synced_child_segments: 0,
      },
    });

    await nextTick();

    const syncBadge = wrapper.find('[data-testid="synced-segments-badge"]');
    expect(syncBadge.exists()).toBe(false);
  });

  it('shows correct singular text for 1 synced child account', async () => {
    wrapper = createWrapper({
      list: {
        ...mockProps.list,
        number_of_synced_child_segments: 1,
      },
    });

    await nextTick();

    const syncBadge = wrapper.find('[data-testid="synced-segments-badge"]');
    expect(syncBadge.exists()).toBe(true);

    const badgeText = syncBadge.text().replace(/\s+/g, ' ');
    expect(badgeText).toContain('Synced to 1 Child Account');
  });

  it('shows correct plural text for multiple synced child accounts', async () => {
    wrapper = createWrapper({
      list: {
        ...mockProps.list,
        number_of_synced_child_segments: 5,
      },
    });

    await nextTick();

    const syncBadge = wrapper.find('[data-testid="synced-segments-badge"]');
    expect(syncBadge.exists()).toBe(true);

    const badgeText = syncBadge.text().replace(/\s+/g, ' ');
    expect(badgeText).toContain('Synced to 5 Child Accounts');
  });

  it('shows correct text for 0 synced child accounts', async () => {
    wrapper = createWrapper({
      list: {
        ...mockProps.list,
        number_of_synced_child_segments: 0,
      },
    });

    await nextTick();

    const syncBadge = wrapper.find('[data-testid="synced-segments-badge"]');
    expect(syncBadge.exists()).toBe(false);
  });

  it('renders selective sync label when selectiveHqSegmentSync is enabled', () => {
    store.getters.featureFlags.selectiveHqSegmentSync = true;
    wrapper = createWrapper();

    expect(wrapper.text()).toContain('Sync to Child Accounts');
    expect(wrapper.text()).not.toContain('Sync to all Child Accounts');
  });

  it('refetches segment via getContactList after sync completes', async () => {
    resetIntegrationsAuthAxiosMocks();
    jest.mocked(authAxios.get).mockImplementation((url) => {
      if (url === 'v2/segments/1/sync-segment-in-progress') {
        return Promise.resolve(createAuthAxiosResponse({ count: 0 }));
      }
      if (url === 'contacts/lists/segment-uuid-1') {
        return Promise.resolve(
          createAuthAxiosResponse({
            contact_list: { number_of_synced_child_segments: 4 },
          })
        );
      }
      return Promise.reject(new Error(`Unexpected authAxios.get: ${url}`));
    });

    wrapper = createWrapper({
      list: {
        ...mockProps.list,
        uuid: 'segment-uuid-1',
      },
    });
    await nextTick();

    EventBus.$emit('sync_segment.segment_synced', { id: 1 });
    await flushPromises();
    await nextTick();

    expect(authAxios.get).toHaveBeenCalledWith('contacts/lists/segment-uuid-1');
  });
});
