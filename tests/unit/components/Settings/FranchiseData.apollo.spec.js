import { mount } from '@vue/test-utils';
import { render, screen, waitFor } from '@testing-library/vue';
import flushPromises from 'flush-promises';
import authAxios from '@/api/AuthAxios';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';
import FranchiseData from '@/components/Settings/FranchiseData.vue';

jest.mock('@/api/AuthAxios');

jest.mock('@/api', () => jest.requireActual('@/api'));

describe('FranchiseDataMappingTable.vue pagination tests', () => {
  let wrapper;

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/franchise/data-types': {
        types: ['tag-1', 'tag-2', 'tag-3', 'tag-4'],
        parent_data: [],
      },
    });
  });

  const renderComponent = ({ featureFlagsOverrides = {} } = {}) => {
    wrapper = render(FranchiseData, {
      propsData: {
        activeType: 'test_type',
      },
      ...createDefaultMocks({
        featureFlags: featureFlagsOverrides,
      }),
    });
    return wrapper;
  };

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
    resetIntegrationsAuthAxiosMocks();
    jest.clearAllMocks();
  });

  it('should render xpl-tabs for the available types', async () => {
    renderComponent();

    await flushPromises();

    const tags = await screen.findAllByText('Formatted: tag-1');
    expect(tags).toHaveLength(2);

    await waitFor(() => {
      const xplTabs = document.querySelector('.xpl-tabs');
      expect(xplTabs).toBeInTheDocument();
    });
  });
});

describe('FranchiseData.vue integrations API coverage', () => {
  let wrapper;

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/franchise/data-types': {
        types: ['credits'],
        parent_data: [],
      },
    });
    setupIntegrationsAuthAxiosPost({
      'accounts/franchise/sync': { message: 'Synced' },
    });
  });

  afterEach(() => {
    wrapper?.unmount();
    resetIntegrationsAuthAxiosMocks();
  });

  it('syncVendor calls authAxios.post for franchise sync', async () => {
    wrapper = mount(FranchiseData, {
      ...createDefaultMocks({
        state: {
          user: {
            current_account: {
              is_child: true,
              active_vendors: ['marianatek'],
            },
          },
        },
      }),
    });

    await flushPromises();
    await wrapper.vm.syncVendor();
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('accounts/franchise/sync');
  });
});
