import { render, screen, waitFor } from '@testing-library/vue';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';
import FranchiseDataMappingTable from '@/components/Settings/FranchiseDataMappingTable.vue';

jest.mock('@/api/AuthAxios');

jest.mock('@/api', () => jest.requireActual('@/api'));

describe('FranchiseDataMappingTable.vue pagination tests', () => {
  let mockMessage;
  let mockRouter;
  let wrapper;

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/franchise/data-types': {
        parent_data: [
          {
            id: 1,
            name: 'Test Mapping',
            type: 'test_type',
          },
        ],
      },
    });

    mockMessage = {
      success: jest.fn(),
      error: jest.fn(),
    };

    mockRouter = {
      push: jest.fn(),
    };
  });

  const renderComponent = ({ featureFlagsOverrides = {} } = {}) => {
    wrapper = render(FranchiseDataMappingTable, {
      propsData: {
        type: 'test_type',
        query: '',
      },
      ...createDefaultMocks(
        {
          featureFlags: { ...featureFlagsOverrides },
          state: {
            user: {
              current_account: {
                is_child: false,
                active_vendors: ['test_vendor'],
              },
            },
          },
        },
        { $message: mockMessage, $router: mockRouter }
      ),
      stubs: ['router-link'],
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

  it('should render xpl-pagination', async () => {
    renderComponent();

    await flushPromises();

    expect(screen.getByText('Test Mapping')).toBeInTheDocument();

    await waitFor(() => {
      const xplPagination = document.querySelector('.xpl-pagination__pager');
      expect(xplPagination).toBeInTheDocument();
    });
  });
});
