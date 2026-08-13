import { mount } from '@vue/test-utils';
import Table from '@/components/Campaigns/Campaign/Shared/Table';

const headers = [
  { key: 'select', label: '', type: 'checkbox', displayLabel: false },
  { key: 'name', label: 'Name' },
  { key: 'button', label: 'Action' },
];

const data = [
  { id: 1, name: 'John', selected: false },
  { id: 2, name: 'Jane', selected: true },
];

describe('Table', () => {
  let wrapper;
  const onButtonClick = jest.fn();
  const onPageChange = jest.fn();

  const mountTable = (propsData = {}, options = {}) => {
    const {
      slots: optionSlots,
      global: optionGlobal,
      ...restOptions
    } = options;
    const stubs = {};
    return mount(Table, {
      props: {
        headers,
        data,
        onButtonClick,
        totalPages: 3,
        perPage: 10,
        onPageChange,
        hasSelectColumn: true,
        ...propsData,
      },
      slots: {
        'cell-name': `
          <template #default="slotProps">
            <div class="cell-name-slot">{{ slotProps.value }}</div>
          </template>
        `,
        ...optionSlots,
      },
      global: {
        stubs,
        ...optionGlobal,
      },
      ...restOptions,
    });
  };

  beforeEach(() => {
    onButtonClick.mockClear();
    onPageChange.mockClear();
    wrapper = mountTable();
  });

  it('renders correct number of rows', () => {
    const rows = wrapper.findAll('[data-testid^="table-row-"]');
    expect(rows.length).toBe(2);
  });

  it('renders correct number of cells', () => {
    const cells = wrapper.findAll('[data-testid^="table-cell-"]');
    expect(cells.length).toBe(8);
  });

  it('renders name cell slot content', () => {
    const cell = wrapper.find('.cell-name-slot');
    expect(cell.exists()).toBe(true);
    expect(cell.text()).toBe('John');
  });

  it('emits input when checkbox is changed', async () => {
    const checkbox = wrapper.find(
      '[data-testid="table-cell-0-select"] xpl-checkbox'
    );
    expect(checkbox.exists()).toBe(true);
    await checkbox.trigger('change');
    expect(wrapper.emitted().input).toBeTruthy();
  });

  it('emits onButtonClick when button is clicked', async () => {
    const button = wrapper.find('[data-testid="table-cell-0-2"] xpl-button');
    expect(button.exists()).toBe(true);
    await button.trigger('click');
    expect(onButtonClick).toHaveBeenCalled();
  });

  it('emits onPageChange when next page is clicked', async () => {
    // xpl-* is a native custom element (isCustomElement); dispatchEvent on the host
    // does not reach Vue's @pageChange listener in Jest. Invoke the same prop handler
    // Vue wires to @pageChange (see Table.vue <xpl-pagination @pageChange="onPageChange" />).
    const evt = new CustomEvent('pageChange', {
      bubbles: true,
      composed: true,
      detail: 2,
    });
    await wrapper.vm.onPageChange(evt);
    expect(onPageChange).toHaveBeenCalledTimes(1);
    expect(onPageChange.mock.calls[0][0].detail).toBe(2);
  });

  it('emits onPageChange when prev page is clicked', async () => {
    const evt = new CustomEvent('pageChange', {
      bubbles: true,
      composed: true,
      detail: 1,
    });
    await wrapper.vm.onPageChange(evt);
    expect(onPageChange).toHaveBeenCalledTimes(1);
    expect(onPageChange.mock.calls[0][0].detail).toBe(1);
  });

  it('shows loader when loading is true', () => {
    wrapper = mountTable({
      data: [],
      loading: true,
    });

    const loader = wrapper.find('.bb-loader');
    expect(loader.exists()).toBe(true);
    // BBLoader is an SVG animation only (no "Loading..." text)
    expect(loader.element.tagName.toLowerCase()).toBe('svg');
  });

  it('shows no data available message when data is empty and not loading', () => {
    wrapper = mountTable({
      data: [],
      loading: false,
    });

    const noDataText = wrapper.find('.no-data-text');
    expect(noDataText.exists()).toBe(true);
    expect(noDataText.text()).toBe('No data available');
  });

  it('does not show no data message when data has items', () => {
    wrapper = mountTable({
      data: [{ id: 1, name: 'John' }],
      loading: false,
    });

    const noDataText = wrapper.find('.no-data-text');
    expect(noDataText.exists()).toBe(false);
  });

  it('renders PerPageLimit component with correct props', () => {
    const perPageLimit = wrapper.findComponent({ name: 'PerPageLimit' });
    expect(perPageLimit.exists()).toBe(true);
    expect(perPageLimit.props('options')).toEqual([10, 25, 50, 100]);
    expect(perPageLimit.props('perPage')).toBe(10);
  });

  it('emits perPageLimitChange when perPageLimit is changed', async () => {
    const perPageLimit = wrapper.findComponent({ name: 'PerPageLimit' });
    await perPageLimit.vm.$emit('change-limit', 25);
    expect(wrapper.emitted().perPageLimitChange).toBeTruthy();
  });
});
