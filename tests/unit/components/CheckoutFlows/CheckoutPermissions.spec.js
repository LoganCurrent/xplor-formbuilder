import authAxios from '@/api/AuthAxios';
import * as api from '@/api';
import CheckoutPermissions from '@/components/CheckoutFlows/CheckoutPermissions.vue';
import { shallowMount } from '@vue/test-utils';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  getCustomTags: jest.fn(),
  getCheckoutFlowPricingOptions: jest
    .fn()
    .mockResolvedValue({ pricing_options: [] }),
}));
const mockGetCustomTagsResponse = {
  tags: [
    {
      id: 80471,
      uuid: '44184aa1-47bb-4117-9e90-bbe935fff6bb',
      name: 'Chris Test Mapping',
    },
    {
      id: 80444,
      uuid: 'b7ba92ad-b208-4b59-b79d-3e921002b6da',
      name: 'hellodemotag',
    },
    {
      id: 80417,
      uuid: '7908e99c-b37a-49ea-89ac-0ceb13884141',
      name: 'demoTag',
    },
  ],
};

const mockGetVendorDataTypesResponse = {
  parent_data: [
    { id: '77466', name: 'ak franchiset ag' },
    { id: '7', name: 'bt test 1' },
    { id: '77468', name: 'test' },
    { id: '77469', name: 'VIP' },
  ],
};

const mockCheckoutFlow = {
  settings: {
    permissionsLoading: false,
    isPermissioned: false,
    permissions: [],
    permission_mappings: [],
    selected_permissions: [],
  },
  access: 'READ_ONLY',
};

describe('CheckoutPermissions.vue', () => {
  let wrapper;
  beforeEach(() => {
    jest.clearAllMocks();
    setupIntegrationsAuthAxiosGet(
      {
        'accounts/franchise/data-types': mockGetVendorDataTypesResponse,
      },
      { mergeDefaults: true }
    );
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const renderComponent = (options = {}) => {
    return shallowMount(CheckoutPermissions, {
      ...options,
      ...(options.stubs && {
        stubs: options.stubs, // Vue 2
        global: { ...options.global, stubs: options.stubs }, // Vue 3
      }),
    });
  };

  it('calls getCustomTags for non-HQ accounts and matches options', async () => {
    api.getCustomTags.mockResolvedValue(mockGetCustomTagsResponse);

    wrapper = renderComponent({
      propsData: {
        checkoutflow: mockCheckoutFlow,
      },
      ...createDefaultMocks({
        getters: {
          isHQ: false,
        },
      }),
    });

    await wrapper.vm.fetchTags();
    expect(api.getCustomTags).toHaveBeenCalled();
    expect(wrapper.vm.settings.permissions).toEqual(
      mockGetCustomTagsResponse.tags
    );

    const choices = wrapper.vm.permissionChoices;
    expect(choices).toHaveLength(mockGetCustomTagsResponse.tags.length);
    choices.forEach((choice, index) => {
      expect(choice.label).toBe(mockGetCustomTagsResponse.tags[index].name);
    });
  });

  it('calls getVendorDataTypes for HQ accounts and matches ApolloSelect options', async () => {
    wrapper = renderComponent({
      propsData: {
        checkoutflow: mockCheckoutFlow,
      },
      ...createDefaultMocks({
        getters: {
          isHQ: true,
        },
      }),
    });

    await wrapper.vm.fetchTags();
    expect(authAxios.get).toHaveBeenCalledWith(
      'accounts/franchise/data-types',
      {
        params: { type: 'tags', query: '', page: 1 },
      }
    );
    expect(wrapper.vm.settings.permissions).toEqual(
      mockGetVendorDataTypesResponse.parent_data.map((item) => ({
        id: Number(item.id),
        name: item.name,
      }))
    );

    const choices = wrapper.vm.permissionChoices;
    expect(choices).toHaveLength(
      mockGetVendorDataTypesResponse.parent_data.length
    );

    choices.forEach((choice, index) => {
      expect(choice.label).toBe(
        mockGetVendorDataTypesResponse.parent_data[index].name
      );
    });
  });

  it('all inputs are disabled if it has READ_ONLY access', () => {
    wrapper = renderComponent({
      propsData: {
        checkoutflow: mockCheckoutFlow,
      },
      ...createDefaultMocks(),
    });

    expect(wrapper.vm.isViewOnly).toBe(true);
    expect(wrapper.vm.isDisabled).toBe(true);
  });
});
