import { render, screen, waitFor } from '@testing-library/vue';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import CheckoutInsights from '@/components/CheckoutFlows/CheckoutInsights.vue';

jest.mock('@/api', () => ({
  getCheckoutFlowStats: jest.fn().mockResolvedValue({
    stats: {
      amount: 15000.5,
      incomplete: 25,
      recovered: 3250.75,
    },
  }),
  checkoutFlowPurchasesAllTimeContacts: jest.fn().mockResolvedValue({
    contacts: {
      data: [
        {
          uuid: 'contact-1',
          first_name: 'John',
          last_name: 'Doe',
          email: 'john.doe@example.com',
          created_at: '2024-01-15 10:30:00',
        },
      ],
      total: 100,
      per_page: 25,
      current_page: 1,
    },
  }),
}));

describe('CheckoutInsights.vue pagination tests', () => {
  let wrapper;

  const renderComponent = ({ featureFlagsOverrides = {} } = {}) => {
    wrapper = render(CheckoutInsights, {
      propsData: {
        checkoutflow: {
          id: 123,
          uuid: 'test-uuid',
          name: 'Test Checkout Flow',
        },
      },
      ...createDefaultMocks({
        featureFlags: { ...featureFlagsOverrides },
      }),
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

    // First verify the content is rendered
    expect(screen.getByText('John Doe')).toBeInTheDocument();

    await waitFor(() => {
      const xplPagination = document.querySelector('.xpl-pagination__pager');
      expect(xplPagination).toBeInTheDocument();
    });
  });
});
