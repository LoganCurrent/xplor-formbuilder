import { mount, shallowMount } from '@vue/test-utils';
import ContactsCreatedDetail from '@/components/Dashboard/Snapshots/details/ContactsCreatedDetail.vue';
import authAxios from '@/api/AuthAxios';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('ContactsCreatedDetail.vue', () => {
  const mockStats = {
    data: [
      { name: 'Account A', todays_contacts_count: 5 },
      { name: 'Account B', todays_contacts_count: 3 },
    ],
    meta: {
      total: 20,
      per_page: 10,
      last_page: 2,
    },
  };

  const listResponse = {
    data: [
      { name: 'Account A', todays_contacts_count: 5 },
      { name: 'Account B', todays_contacts_count: 3 },
    ],
    meta: {
      total: 20,
      per_page: 10,
      last_page: 2,
    },
  };

  const paginationStub = {
    template:
      '<div class="xpl-pagination" data-test-pagination @click="$emit(\'pageChange\', { detail: 2 })"></div>',
    props: ['totalPages'],
  };

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet(
      { 'v2/accounts/contacts': listResponse },
      { mergeDefaults: true }
    );
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const createWrapper = ({ shallow = false } = {}) => {
    const mocksOpts = createDefaultMocks();
    const mountFn = shallow ? shallowMount : mount;

    return mountFn(ContactsCreatedDetail, {
      propsData: { stats: mockStats },
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        stubs: {
          ...mocksOpts.global.stubs,
          ContactsCreatedTable: shallow ? false : undefined,
          'xpl-pagination': paginationStub,
        },
      },
    });
  };

  it('loads subaccounts list via authAxios on mount', async () => {
    const wrapper = createWrapper({ shallow: true });
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith(
      'v2/accounts/contacts?page=1&limit=10'
    );
    expect(wrapper.vm.statsData).toEqual(listResponse);
    wrapper.unmount();
  });

  it('shows pagination when total exceeds page size', async () => {
    const wrapper = createWrapper({ shallow: true });
    await flushPromises();

    expect(wrapper.vm.showPagination).toBe(true);
    expect(wrapper.find('[data-test-pagination]').exists()).toBe(true);
    wrapper.unmount();
  });

  it('hides pagination when total is less than or equal to page size', async () => {
    setupIntegrationsAuthAxiosGet(
      {
        'v2/accounts/contacts': {
          data: [],
          meta: { total: 5, per_page: 10, last_page: 1 },
        },
      },
      { mergeDefaults: true }
    );

    const mocksOpts = createDefaultMocks();
    const wrapper = shallowMount(ContactsCreatedDetail, {
      propsData: {
        stats: {
          data: [],
          meta: { total: 5, per_page: 10, last_page: 1 },
        },
      },
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        stubs: {
          ...mocksOpts.global.stubs,
          ContactsCreatedTable: false,
          'xpl-pagination': paginationStub,
        },
      },
    });
    await flushPromises();

    expect(wrapper.vm.showPagination).toBe(false);
    expect(wrapper.find('[data-test-pagination]').exists()).toBe(false);
    wrapper.unmount();
  });

  it('fetches sorted subaccounts via authAxios when a column header is clicked', async () => {
    const wrapper = createWrapper();
    await flushPromises();
    jest.mocked(authAxios.get).mockClear();

    await wrapper.find('.table-header').trigger('click');
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith(
      'v2/accounts/contacts?page=null&limit=10&sort=name_asc'
    );
    wrapper.unmount();
  });

  it('fetches paginated subaccounts via authAxios when page is changed', async () => {
    const wrapper = createWrapper({ shallow: true });
    await flushPromises();
    jest.mocked(authAxios.get).mockClear();

    const pagination = wrapper.find('xpl-pagination');
    await pagination.trigger('pageChange', { detail: 2 });
    await flushPromises();

    expect(wrapper.vm.page).toBe(2);
    expect(authAxios.get).toHaveBeenCalledWith(
      'v2/accounts/contacts?page=2&limit=10'
    );
    wrapper.unmount();
  });
});
