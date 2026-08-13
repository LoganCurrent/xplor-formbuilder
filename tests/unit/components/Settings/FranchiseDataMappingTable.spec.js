import { mount, shallowMount } from '@vue/test-utils';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
import FranchiseDataMappingTable from '@/components/Settings/FranchiseDataMappingTable.vue';
import authAxios from '@/api/AuthAxios';
import flushPromises from 'flush-promises';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));
jest.mock('@/event-bus');

describe('FranchiseDataMappingTable.vue', () => {
  const props = { type: 'free_credits', query: '' };

  const mountOptions = () =>
    createDefaultMocks({
      state: {
        user: {
          current_account: {
            is_child: false,
            active_vendors: ['marianatek'],
          },
        },
      },
    });

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/franchise/data-types': {
        parent_data: [
          { id: '185', name: 'Testing FC Update', required: 'false' },
          { id: '186', name: 'new free credits', required: 'false' },
        ],
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('renders correctly', async () => {
    const mocksOpts = mountOptions();
    const wrapper = mount(FranchiseDataMappingTable, {
      props,
      global: mocksOpts.global,
    });

    await nextTick();

    expect(wrapper.find('.card-style').exists()).toBe(true);
    expect(wrapper.find('.bb-table-container').exists()).toBe(true);
  });

  it('fetches and renders data correctly', async () => {
    const mocksOpts = mountOptions();
    const wrapper = shallowMount(FranchiseDataMappingTable, {
      props,
      global: mocksOpts.global,
    });

    await flushPromises();
    await nextTick();
    expect(wrapper.vm.tableData.length).toBe(2);
  });

  it('adds new data point correctly', async () => {
    setupIntegrationsAuthAxiosPost({
      'accounts/franchise/data-point': {
        message: 'Data point added',
        type_id: '187',
      },
    });

    const mocksOpts = mountOptions();
    const wrapper = shallowMount(FranchiseDataMappingTable, {
      props,
      global: mocksOpts.global,
    });

    wrapper.setData({ name: 'New Data Point' });
    await wrapper.vm.addNew();

    expect(authAxios.post).toHaveBeenCalledWith(
      'accounts/franchise/data-point',
      {
        vendor: 'marianatek',
        name: 'New Data Point',
        type: 'free_credits',
      }
    );
    expect(wrapper.vm.name).toBe(null);
  });

  it('deletes association correctly', async () => {
    const mocksOpts = mountOptions();
    const wrapper = shallowMount(FranchiseDataMappingTable, {
      props,
      global: mocksOpts.global,
    });

    wrapper.vm.deleteAssociation({ name: 'Test', id: '185' });
    expect(wrapper.vm.deleteDataMapping).toBe(true);
    expect(wrapper.vm.deleteAssociationName).toBe('Test');
    expect(wrapper.vm.deleteAssociationId).toBe('185');
  });

  it('updates mapping relationship via authAxios', async () => {
    setupIntegrationsAuthAxiosPost({
      'accounts/franchise/map': { message: 'Mapped' },
    });

    const mocksOpts = mountOptions();
    const wrapper = shallowMount(FranchiseDataMappingTable, {
      props,
      global: mocksOpts.global,
    });

    await flushPromises();

    const type = {
      id: '185',
      edit: true,
      equivalent: { child_id: '999' },
    };

    await wrapper.vm.updateRelationship(type);

    expect(authAxios.post).toHaveBeenCalledWith('accounts/franchise/map', {
      franchise_id: '185',
      child_id: '999',
    });
  });

  it('updates vendor data point via authAxios', async () => {
    setupIntegrationsAuthAxiosPut({
      'accounts/franchise/data-point/185': { message: 'Updated' },
    });

    const mocksOpts = mountOptions();
    const wrapper = shallowMount(FranchiseDataMappingTable, {
      props,
      global: mocksOpts.global,
    });

    await flushPromises();
    await wrapper.vm.updateType({ id: '185', required: 'true' });

    expect(authAxios.put).toHaveBeenCalledWith(
      'accounts/franchise/data-point/185',
      { required: 'true' }
    );
  });
});
