import { render, screen, waitFor } from '@testing-library/vue';
import flushPromises from 'flush-promises';
import authAxios from '@/api/AuthAxios';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';
import Clicked from '@/components/ScheduledItems/EmailStats/Clicked.vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('Clicked.vue pagination tests', () => {
  let mocksOpts;
  let wrapper;

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
    resetIntegrationsAuthAxiosMocks();
    
    setupIntegrationsAuthAxiosGet({
      'emails/123/performance-contacts/click': () => ({
        contacts: {
          data: [
            {
              email: 'test@example.com',
              contact_uuid: '123',
              link: 'https://example.com',
              latest_timestamp: '2024-01-15T10:00:00Z',
            },
          ],
          total: 15,
          per_page: 10,
          current_page: 1,
        },
        most_clicked: [
          {
            link: 'https://example.com/popular',
            count: 100,
          },
        ],
      }),
    });
  });

  const renderComponent = () => {
    wrapper = render(Clicked, {
      propsData: {
        typeUuid: '123',
      },
      ...mocksOpts,
    });
    return wrapper;
  };

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
    jest.clearAllMocks();
  });

  it('should render xpl-pagination', async () => {
    renderComponent();

    await flushPromises();

    // First verify both tables are rendered
    expect(screen.getByText('Most Clicked')).toBeInTheDocument();
    expect(
      screen.getAllByText('https://example.com/popular')[0]
    ).toBeInTheDocument();
    expect(screen.getAllByText('test@example.com')[0]).toBeInTheDocument();

    await waitFor(() => {
      const xplPagination = document.querySelector('.xpl-pagination__pager');
      expect(xplPagination).toBeInTheDocument();
    });
  });
});
