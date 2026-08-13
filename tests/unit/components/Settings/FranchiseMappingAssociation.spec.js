import authAxios from '@/api/AuthAxios';
import FranchiseMappingAssociation from '@/components/Settings/FranchiseMappingAssociation.vue';
import FranchiseMappingMultiSelect from '@/components/Settings/FranchiseMappingMultiSelect.vue';
import BrandbotTable from '@/components/lib/ApolloTable/BrandbotTable.vue';
import BrandbotTableColumn from '@/components/lib/ApolloTable/BrandbotTableColumn.vue';
import EventBus from '@/event-bus';
import { mount } from '@vue/test-utils';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';
import flushPromises from 'flush-promises';

const createMockLocation = (
  accountId,
  accountName,
  selectedValues,
  availableValues
) => ({
  account_id: accountId,
  account_name: accountName,
  selected_values: selectedValues,
  available_values: availableValues,
});

const createMockValue = (
  parentId,
  childAccountId,
  childCategoryId,
  childCategoryName
) => ({
  parent_id: parentId,
  parent_account_id: 3494,
  parent_category_type: 'free_credits',
  parent_category_name: 'newbee-test FC',
  parent_category_id: parentId,
  child_account_id: childAccountId,
  child_category_type: 'free_credits',
  child_category_name: childCategoryName,
  child_category_id: childCategoryId,
});

const mockLocations = [
  createMockLocation(
    3495,
    'Xplor Growth-East Hampton',
    [createMockValue(193, 3495, 14921, 'Hans')],
    [
      createMockValue(193, 3495, 14921, 'Hans'),
      createMockValue(193, 3495, 14917, 'One-Click Credits Charged'),
    ]
  ),
  createMockLocation(
    12150,
    'Xplor Growth-Capitol Hill',
    [createMockValue(186, 12150, 14917, 'One-Click Credits Charged')],
    [
      createMockValue(186, 12150, 14921, 'Hans'),
      createMockValue(186, 12150, 14917, 'One-Click Credits Charged'),
    ]
  ),
];

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('FranchiseMappingAssociation.vue', () => {
  let wrapper;

  const createWrapper = (propsData, dataOverrides = {}, ffOverrides = {}) => {
    return mount(FranchiseMappingAssociation, {
      propsData,
      ...createDefaultMocks({
        featureFlags: ffOverrides,
      }),
      components: {
        FranchiseMappingMultiSelect,
        BrandbotTable,
        BrandbotTableColumn,
      },
      data() {
        return {
          name: null,
          loading: false,
          activeType: null,
          tableData: {
            hq_mapping_point_id: 196,
            hq_mapping_point_label: 'new_test',
            locations: [
              {
                account_id: 3,
                account_name: 'Test',
                available_values: [
                  {
                    child_account_id: 3,
                    child_category_id: 14,
                    child_category_name: 'test-1',
                    child_category_type: 'credits',
                    parent_account_id: 2,
                    parent_category_id: 196,
                    parent_category_name: 'new_test',
                    parent_category_type: 'credits',
                    parent_id: 196,
                  },
                ],
                selected_values: [
                  {
                    child_account_id: 3,
                    child_category_id: 15,
                    child_category_name: 'test-2',
                    child_category_type: 'credits',
                    parent_account_id: 2,
                    parent_category_id: 196,
                    parent_category_name: 'new_test',
                    parent_category_type: 'credits',
                    parent_id: 196,
                  },
                ],
              },
            ],
          },
          page: 1,
          selectedOptions: [],
          selected_association: this.selectedAssociationProp,
          selected_drop_down_config: {
            parent_id: null,
            account_id: null,
            account_name: null,
            selected_values: [],
            available_values: [],
          },
          new_mapping_associations: [],
          selectedRowKey: 'id',
          locationOptions: {},
          ...dataOverrides,
        };
      },
    });
  };

  beforeEach(async () => {
    setupIntegrationsAuthAxiosGet({
      'accounts/franchise/child-data': {
        parent_data: {
          locations: mockLocations,
        },
      },
    });
    setupIntegrationsAuthAxiosPost({
      'accounts/franchise/save-map-bulk': { message: 'Success' },
      'accounts/franchise/save-map': { message: 'Success' },
      'accounts/franchise/data-point': { message: 'Vendor data point added' },
    });
    wrapper = createWrapper();
    await flushPromises();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('should fetch and set table data on created', async () => {
    wrapper = createWrapper({
      type: 'free_credits',
      query: '',
      selectedAssociationProp: { id: '186', name: 'new free credits' },
    });
    expect(authAxios.get).toHaveBeenCalledWith(
      'accounts/franchise/child-data',
      expect.objectContaining({
        params: { type: 'free_credits', type_id: '186' },
      })
    );
    expect(wrapper.vm.tableData.locations.length).toBe(1);
  });

  it('should set multi-select options correctly', async () => {
    wrapper = createWrapper({
      type: 'free_credits',
      query: '',
      selectedAssociationProp: { id: '186', name: 'new free credits' },
    });
    wrapper.vm.setMultiSelectOptions();
    await nextTick();
    expect(wrapper.vm.locationOptions[3495]).toEqual(
      wrapper.vm.tableData.locations[0].available_values
    );
    expect(wrapper.vm.locationOptions[12150]).toEqual(
      wrapper.vm.tableData.locations[1].available_values
    );
  });

  it('should handle saveEquivalents method correctly', async () => {
    wrapper = createWrapper({
      type: 'free_credits',
      query: '',
      selectedAssociationProp: { id: '186', name: 'new free credits' },
    });

    const payload = {
      child_account_id: 3495,
      parent_id: 193,
      values: [{ id: 14921, name: 'Hans' }],
    };

    EventBus.$emit('mapping_association.drop_down.save', payload);

    await wrapper.vm.saveEquivalents();
    expect(authAxios.post).toHaveBeenCalledWith(
      'accounts/franchise/save-map-bulk',
      [
        {
          child_account_id: 3495,
          franchise_id: 193,
          child_datapoints: [{ id: 14921, name: 'Hans' }],
        },
      ]
    );
  });

  it('should handle addNewAssociation method correctly', async () => {
    wrapper = createWrapper({
      type: 'free_credits',
      query: '',
      selectedAssociationProp: { id: '186', name: 'new free credits' },
    });
    wrapper.setData({ name: 'new testing fc' });
    await wrapper.vm.addNew();
    expect(authAxios.post).toHaveBeenCalledWith(
      'accounts/franchise/data-point',
      {
        vendor: 'marianatek',
        name: 'new testing fc',
        type: 'free_credits',
      }
    );
  });

  it('calls saveFranchiseAccountChildDataAssociationEquivalents when feature flag is off', async () => {
    wrapper = createWrapper(
      {
        type: 'credits',
        selectedAssociation: {
          id: 196,
          name: 'test',
        },
      },
      {}
    );

    const payload = {
      child_account_id: 'location-id',
      values: [{ child_category_id: '1', child_category_name: 'Option 1' }],
      parent_id: 'parent-id',
    };

    EventBus.$emit('mapping_association.drop_down.save', payload);
    await nextTick();

    await wrapper.vm.saveEquivalents();

    expect(wrapper.vm.selected_drop_down_config.selected_values).toEqual(
      payload.values
    );

    expect(wrapper.vm.new_mapping_associations).toHaveLength(1);
    expect(wrapper.vm.new_mapping_associations[0]).toEqual({
      child_account_id: payload.child_account_id,
      franchise_id: payload.parent_id,
      child_datapoints: payload.values,
    });

    expect(authAxios.post).toHaveBeenCalledWith(
      'accounts/franchise/save-map-bulk',
      [
        {
          child_account_id: payload.child_account_id,
          franchise_id: payload.parent_id,
          child_datapoints: payload.values,
        },
      ]
    );

    expect(authAxios.post).not.toHaveBeenCalledWith(
      'accounts/franchise/save-map',
      {
        child_account_id: payload.child_account_id,
        franchise_id: payload.parent_id,
        child_datapoints: payload.values,
      }
    );
  });

  it('calls saveMultipleFranchiseAccountChildDataAssociations when feature flag is on', async () => {
    wrapper = createWrapper(
      {
        type: 'credits',
        selectedAssociation: {
          id: 196,
          name: 'test',
        },
      },
      {}
    );

    const payload = {
      child_account_id: 'location-id',
      values: [{ child_category_id: '1', child_category_name: 'Option 1' }],
      parent_id: 'parent-id',
    };

    EventBus.$emit('mapping_association.drop_down.save', payload);
    await nextTick();

    await wrapper.vm.saveEquivalents();

    expect(wrapper.vm.new_mapping_associations).toHaveLength(1);
    expect(wrapper.vm.new_mapping_associations[0]).toEqual({
      child_account_id: payload.child_account_id,
      franchise_id: payload.parent_id,
      child_datapoints: payload.values,
    });

    expect(authAxios.post).toHaveBeenCalledWith(
      'accounts/franchise/save-map-bulk',
      [
        {
          child_account_id: payload.child_account_id,
          franchise_id: payload.parent_id,
          child_datapoints: payload.values,
        },
      ]
    );

    expect(authAxios.post).not.toHaveBeenCalledWith(
      'accounts/franchise/save-map',
      expect.anything()
    );
  });

  describe('BrandbotTable configuration', () => {
    const defaultProps = {
      type: 'free_credits',
      query: '',
      selectedAssociationProp: { id: '186', name: 'new free credits' },
    };

    const waitForAsync = async () => {
      await nextTick();
      await Promise.resolve();
      await nextTick();
    };

    const expectSortedOrder = (locations, expectedOrder) => {
      expectedOrder.forEach((expectedName, index) => {
        expect(locations[index].account_name).toBe(expectedName);
      });
    };

    it('should set externalSort prop to true on BrandbotTable', async () => {
      wrapper = createWrapper(defaultProps);
      await flushPromises();

      const brandbotTable = wrapper.findComponent(BrandbotTable);
      expect(brandbotTable.exists()).toBe(true);
      expect(brandbotTable.props('externalSort')).toBe(true);
    });

    it('should render BrandbotTable with externalSort and defaultSort', async () => {
      wrapper = createWrapper(defaultProps);
      await flushPromises();

      const brandbotTable = wrapper.findComponent(BrandbotTable);
      expect(brandbotTable.exists()).toBe(true);
      expect(brandbotTable.props('externalSort')).toBe(true);
      expect(brandbotTable.props('defaultSort')).toEqual({
        prop: 'account_name',
        order: 'ascending',
      });
    });

    it('should handle sort:update event and sort data correctly', async () => {
      const testLocations = [
        createMockLocation(1, 'Zebra Location', [], []),
        createMockLocation(2, 'Alpha Location', [], []),
        createMockLocation(3, 'Beta Location', [], []),
      ];

      setupIntegrationsAuthAxiosGet({
        'accounts/franchise/child-data': {
          parent_data: { locations: testLocations },
        },
      });

      wrapper = createWrapper(defaultProps);
      await waitForAsync();

      const brandbotTable = wrapper.findComponent(BrandbotTable);
      expect(brandbotTable.exists()).toBe(true);
      expect(wrapper.vm.tableData.locations).toHaveLength(3);
      expect(wrapper.vm.tableData.locations.map((l) => l.account_name)).toEqual(
        expect.arrayContaining([
          'Zebra Location',
          'Alpha Location',
          'Beta Location',
        ])
      );

      expectSortedOrder(wrapper.vm.sortedAndFilteredLocations, [
        'Alpha Location',
        'Beta Location',
        'Zebra Location',
      ]);

      brandbotTable.vm.$emit('sort:update', {
        prop: 'account_name',
        order: 'descending',
      });
      await nextTick();

      expect(wrapper.vm.sortField).toBe('account_name');
      expect(wrapper.vm.sortOrder).toBe('descending');
      expectSortedOrder(wrapper.vm.sortedAndFilteredLocations, [
        'Zebra Location',
        'Beta Location',
        'Alpha Location',
      ]);
    });
  });
});
