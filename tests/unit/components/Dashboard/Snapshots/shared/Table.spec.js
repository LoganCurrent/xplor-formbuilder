import { mount } from '@vue/test-utils';
import SharedTable from '@/components/Dashboard/Snapshots/shared/Table.vue';

describe('ContactsCreatedDetail.vue', () => {
  const headers = [
    { key: 'name', label: 'Name' },
    { key: 'todays_contacts_count', label: 'Created contacts' },
  ];
  const data = [
    ['Test account 1', '5'],
    ['Test account 2', '6'],
  ];

  it('renders the table headers correctly', () => {
    const wrapper = mount(SharedTable, {
      propsData: { headers, data },
    });
    const ths = wrapper.findAll('thead th');
    expect(ths.length).toBe(headers.length);
    headers.forEach((header, index) => {
      expect(ths.at(index).text()).toContain(header.label);
    });
  });

  it('renders the table rows correctly', () => {
    const wrapper = mount(SharedTable, {
      propsData: { headers, data },
    });
    const rows = wrapper.findAll('tbody tr');
    expect(rows.length).toBe(data.length);
    for (let rowIndex = 0; rowIndex < rows.length; rowIndex++) {
      const row = rows.at(rowIndex);
      const cells = row.findAll('td');
      expect(cells.length).toBe(data[rowIndex].length);
      data[rowIndex].forEach((value, colIndex) => {
        expect(cells.at(colIndex).text()).toBe(value);
      });
    }
  });

  it('emits sort-changed with correct values on sort click', async () => {
    const wrapper = mount(SharedTable, {
      propsData: { headers, data },
    });
    const firstHeader = wrapper.findAll('.table-header').at(0);
    await firstHeader.trigger('click');

    expect(wrapper.emitted('sort-changed')).toBeTruthy();
    expect(wrapper.emitted('sort-changed')[0][0]).toEqual({
      sortField: 'name',
      sortOrder: 'asc',
    });

    await firstHeader.trigger('click');
    expect(wrapper.emitted('sort-changed')[1][0]).toEqual({
      sortField: 'name',
      sortOrder: 'desc',
    });

    await firstHeader.trigger('click');
    expect(wrapper.emitted('sort-changed')[2][0]).toEqual({
      sortField: null,
      sortOrder: null,
    });
  });

  it('shows sort icon only when column is sorted', async () => {
    const wrapper = mount(SharedTable, {
      props: { headers, data },
    });

    const firstHeader = wrapper.findAll('.table-header').at(0);
    await firstHeader.trigger('click');

    expect(wrapper.vm.sortField).toBe('name');
    expect(wrapper.find('xpl-icon').exists()).toBe(true);
  });
});
