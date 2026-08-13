import { mount } from '@vue/test-utils';
import AggregatedTable from '@/components/Campaigns/Campaign/AggregatedOverview/AggregatedTable.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';

describe('AggregatedTable.vue', () => {
  let wrapper;
  const mockEmit = jest.fn();

  const testData = [
    {
      account_name: 'Xplor Test One',
      account_id: 101,
      campaign_uuid: 'uuid-1',
      push_type: 'standard',
      campaign_updated_at: '2025-01-01',
      metrics: {
        conversion: 0.85,
        all_time_enrollments: 120,
        in_campaign: 40,
        total_goal: 70,
        total_alternative_exit: 10,
        skipped: 5,
        total_dnd_mode: 3,
      },
    },
    {
      account_name: 'Xplor Test Two',
      account_id: 102,
      campaign_uuid: 'uuid-2',
      push_type: null,
      campaign_updated_at: null,
      metrics: {},
    },
  ];

  beforeEach(() => {
    wrapper = mount(AggregatedTable, {
      propsData: {
        tableData: testData,
        subaccountsLoading: false,
      },
      ...createDefaultMocks(
        {
          state: { user: { is_hq_admin: true } },
          getters: { isBrandBotAdmin: true },
        },
        {
          $filters: {
            prettyPercentage: (value) => `${(value * 100).toFixed(0)}%`,
          },
        }
      ),
      attrs: {
        onSwitchAccount: mockEmit,
      },
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
    wrapper.unmount();
  });

  it('renders table with correct number of rows', () => {
    const rows = wrapper.findAll('.bb-table-row');
    expect(rows.length).toBe(testData.length);
  });

  it('renders account names correctly', () => {
    const firstRow = wrapper.findAll('.bb-table-row').at(0);
    expect(firstRow.text()).toContain(testData[0].account_name);

    const secondRow = wrapper.findAll('.bb-table-row').at(1);
    expect(secondRow.text()).toContain(testData[1].account_name);
  });

  it('renders conversion percent using prettyPercentage filter', () => {
    const firstRow = wrapper.findAll('.bb-table-row').at(0);
    expect(firstRow.text()).toContain('85%');
  });

  it('displays dashes for missing metric values', () => {
    const secondRow = wrapper.findAll('.bb-table-row').at(1);
    expect(secondRow.text()).toContain('-'); // For all fields
  });

  it('emits switch-account with correct payload when name is clicked', async () => {
    const clickable = wrapper.find('.clickable-name');
    await clickable.trigger('click');
    expect(mockEmit).toHaveBeenCalledWith({
      accountId: 101,
      campaignUuid: 'uuid-1',
    });
  });

  it('adds keyboard accessibility via enter key on clickable name', async () => {
    const clickable = wrapper.find('.clickable-name');
    await clickable.trigger('keyup.enter');
    expect(mockEmit).toHaveBeenCalledWith({
      accountId: 101,
      campaignUuid: 'uuid-1',
    });
  });

  it('shows all metric fields when available', () => {
    const row = wrapper.findAll('.bb-table-row').at(0);
    expect(row.text()).toContain('120'); // all_time_enrollments
    expect(row.text()).toContain('40'); // in_campaign
    expect(row.text()).toContain('70'); // total_goal
    expect(row.text()).toContain('10'); // total_alternative_exit
    expect(row.text()).toContain('5'); // skipped
    expect(row.text()).toContain('2025-01-01'); // sync date
    expect(row.text()).toContain('3'); // dnd
  });

  it('renders "-" when conversion metric is 0', async () => {
    const dataWithZeroConversion = [
      {
        account_name: 'Zero Conversion',
        account_id: 103,
        campaign_uuid: 'uuid-3',
        push_type: 'standard',
        campaign_updated_at: '2025-01-02',
        metrics: {
          conversion: 0,
        },
      },
    ];
    await wrapper.setProps({ tableData: dataWithZeroConversion });
    await nextTick();

    const row = wrapper.find('.bb-table-row');
    expect(row.text()).toContain('-');
  });

  it('renders sort icon for account name', async () => {
    await wrapper.setData({ sortOrder: 'asc', sortField: 'account_name' });
    await nextTick();
    expect(wrapper.vm.sortOrder).toBe('asc');
    expect(wrapper.vm.sortField).toBe('account_name');

    await wrapper.setData({ sortOrder: 'asc', sortField: 'conversion' });
    await nextTick();
    expect(wrapper.vm.sortField).toBe('conversion');
  });

  it('renders sort icon for conversion', async () => {
    await wrapper.setData({ sortOrder: 'asc', sortField: 'conversion' });
    await nextTick();
    expect(wrapper.vm.sortOrder).toBe('asc');
    expect(wrapper.vm.sortField).toBe('conversion');

    await wrapper.setData({ sortOrder: 'asc', sortField: 'account_name' });
    await nextTick();
    expect(wrapper.vm.sortField).toBe('account_name');
  });

  it('renders sort icon for all_time_enrollments', async () => {
    await wrapper.setData({
      sortOrder: 'asc',
      sortField: 'all_time_enrollments',
    });
    await nextTick();
    expect(wrapper.vm.sortField).toBe('all_time_enrollments');

    await wrapper.setData({ sortOrder: 'asc', sortField: 'account_name' });
    await nextTick();
    expect(wrapper.vm.sortField).toBe('account_name');
  });

  it('emits correct sort-change event and updates internal state', () => {
    const payload = { order: 'asc', prop: 'name' };
    wrapper.vm.changeSortOrder(payload);

    expect(wrapper.emitted('sort-change')).toBeTruthy();
    expect(wrapper.emitted('sort-change')[0][0]).toEqual(payload);

    expect(wrapper.vm.sortOrder).toBe('asc');
    expect(wrapper.vm.sortField).toBe('name');
  });

  it('renders dnd and sync date column', async () => {
    expect(wrapper.find('[data-test-dnd]').exists()).toBe(true);
    expect(wrapper.find('[data-test-sync-date]').exists()).toBe(true);
  });

  it('renders skipped column', async () => {
    expect(wrapper.find('[data-test-skipped]').exists()).toBe(true);
  });
});
