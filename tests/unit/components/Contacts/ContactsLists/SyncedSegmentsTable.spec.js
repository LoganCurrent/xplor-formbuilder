import { mount } from '@vue/test-utils';
import SyncedSegmentsTable from '@/components/Contacts/ContactLists/SyncedSegmentsTable.vue';
import { createDefaultMocks } from 'tests/test-helpers';
const tableData = [
  {
    id: 1,
    name: 'Child Account 1',
    email: 'child1@example.com',
    updated_at: { date: '2023-01-01 10:00:00' },
    contact_stats: {
      contacts_count: 150,
      email_subscribed_count: 120,
      sms_optin_count: 80,
    },
    contact_list: {
      uuid: 'segment-uuid-1',
      updated_at: '2023-01-01 10:00:00',
    },
    selected: false,
  },
  {
    id: 2,
    name: 'Child Account 2',
    email: 'child2@example.com',
    updated_at: { date: '2023-01-02 11:00:00' },
    contact_stats: {
      contacts_count: 75,
      email_subscribed_count: 60,
      sms_optin_count: 45,
    },
    contact_list: {
      uuid: 'segment-uuid-2',
      updated_at: '2023-01-02 11:00:00',
    },
    selected: true,
  },
  {
    id: 3,
    name: 'Child Account 3',
    email: 'child3@example.com',
    updated_at: { date: '2023-01-03 12:00:00' },
    contact_stats: {
      contacts_count: 200,
      email_subscribed_count: 180,
      sms_optin_count: 120,
    },
    contact_list: {
      uuid: 'segment-uuid-3',
      updated_at: '2023-01-03 12:00:00',
    },
    selected: false,
  },
];

describe('SyncedSegmentsTable.vue', () => {
  let wrapper;

  const createWrapper = (propsData = {}) => {
    const mocksOpts = createDefaultMocks(
      {},
      {
        $filters: {
          humanDate: (date) => `formatted-${date}`,
          humanDateTimeTz: (date) => `formatted-${date}`,
        },
      }
    );
    return mount(SyncedSegmentsTable, {
      propsData: {
        tableData,
        ...propsData,
      },
      ...mocksOpts,
    });
  };

  beforeEach(() => {
    wrapper = createWrapper();
  });

  afterEach(() => {
    wrapper.unmount();
  });

  it('renders table with correct data and columns', () => {
    expect(wrapper.exists()).toBe(true);
    expect(wrapper.props('tableData')).toHaveLength(3);
  });

  it('handles empty table data', () => {
    const emptyWrapper = createWrapper({ tableData: [] });
    expect(emptyWrapper.exists()).toBe(true);
    expect(emptyWrapper.props('tableData')).toHaveLength(0);
    emptyWrapper.unmount();
  });

  describe('Account Name Click Functionality', () => {
    it('emits switchAccount event when clicking child account name', async () => {
      const childAccountSpan = wrapper.find('.child-account-column');
      expect(childAccountSpan.exists()).toBe(true);

      await childAccountSpan.trigger('click');

      const emittedEvents = wrapper.emitted('switchAccount');
      expect(emittedEvents).toBeTruthy();
    });

    it('emits correct payload structure for switchAccount event', async () => {
      const childAccountSpan = wrapper.find('.child-account-column');
      expect(childAccountSpan.exists()).toBe(true);

      await childAccountSpan.trigger('click');

      const emittedEvents = wrapper.emitted('switchAccount');
      expect(emittedEvents).toBeTruthy();
      expect(emittedEvents[0][0]).toEqual({
        accountId: 1,
        segmentUuid: 'segment-uuid-1',
      });
    });

    it('handles multiple clicks correctly', async () => {
      // Get all child account spans
      const childAccountSpans = wrapper.findAll('.child-account-column');
      expect(childAccountSpans.length).toBeGreaterThan(1);

      // First click
      await childAccountSpans.at(0).trigger('click');

      // Second click
      await childAccountSpans.at(1).trigger('click');

      const emittedEvents = wrapper.emitted('switchAccount');
      expect(emittedEvents).toBeTruthy();
      expect(emittedEvents).toHaveLength(2);

      expect(emittedEvents[0][0]).toEqual({
        accountId: 1,
        segmentUuid: 'segment-uuid-1',
      });

      expect(emittedEvents[1][0]).toEqual({
        accountId: 2,
        segmentUuid: 'segment-uuid-2',
      });
    });
  });

  describe('Table Column Rendering', () => {
    it('renders all required columns', () => {
      expect(wrapper.exists()).toBe(true);

      const html = wrapper.html();

      expect(html).toContain('Child Account');
      expect(html).toContain('Number of Contacts');
      expect(html).toContain('Last Sync');
      expect(html).toContain('Subscribed to Email');
      expect(html).toContain('Subscribed to SMS');
    });
  });
});
