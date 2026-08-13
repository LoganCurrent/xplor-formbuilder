import { mount } from '@vue/test-utils';
import AggregatedOverview from '@/components/Campaigns/Campaign/AggregatedOverview/AggregatedOverview.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';
import BBLoader from '@/components/lib/BBLoader.vue';
import AggregatedCards from '@/components/Campaigns/Campaign/AggregatedOverview/AggregatedCards.vue';
import PerPageLimit from '@/components/Campaigns/Campaign/Shared/PerPageLimit.vue';
import authAxios from '@/api/AuthAxios';
import flushPromises from 'flush-promises';
import XplSearch from '@/components/lib/XplSearch.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
}));

describe('AggregatedOverview.vue', () => {
  let wrapper;

  const createWrapper = ({
    isLoading = false,
    isHQ = true,
    countOfSyncedChildAccounts = 0,
  } = {}) => {
    return mount(AggregatedOverview, {
      propsData: {
        campaignId: '127',
        countOfSyncedChildAccounts,
      },
      ...createDefaultMocks({
        state: { user: { is_hq_admin: true } },
        getters: { isHQ },
      }),
      stubs: {
        AggregatedCards: true,
        BBLoader: true,
        'xpl-pagination': true,
        PerPageLimit: true,
        XplSearch,
        'xpl-badge': false, // Don't stub badge component so we can test it
      },
      data() {
        return {
          isLoading,
          aggregatedStats: {
            totals: {
              all_time_enrollments: 0,
              in_campaign: 0,
              total_goal: 0,
              total_alternative_exit: 0,
            },
          },
          subaccountsData: {
            subaccounts: [
              {
                campaign_updated_at: '17-01-2024',
              },
            ],
            metadata: {
              total: 1,
              limit: 10,
              current_page: 1,
              last_page: 1,
            },
          },
        };
      },
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
    setupIntegrationsAuthAxiosGet({
      'campaigns/*/aggregate-metrics': {
        campaign: {
          id: 127,
          name: 'test',
        },
        totals: {
          all_time_enrollments: 0,
          in_campaign: 0,
          total_goal: 0,
          total_alternative_exit: 0,
          skipped: 0,
        },
      },
      'campaigns/*/aggregate-metrics/subaccounts': {
        subaccounts: [{ campaign_updated_at: '17-01-2024' }],
        metadata: {
          total: 1,
          limit: 10,
          current_page: 1,
          last_page: 1,
        },
      },
    });
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
    }
    resetIntegrationsAuthAxiosMocks();
  });

  it('renders header, details button and AggregatedCards when not loading', () => {
    wrapper = createWrapper();

    expect(wrapper.find('.display-medium').text()).toBe('Aggregated Overview');
    expect(wrapper.find('button.details-button').exists()).toBe(true);
    expect(wrapper.findComponent(AggregatedCards).exists()).toBe(true);
  });

  it('toggles showDetails and icon text when details button is clicked', async () => {
    wrapper = createWrapper();

    const detailsButton = wrapper.find('button.details-button');
    expect(detailsButton.exists()).toBe(true);
    const icon = detailsButton.findComponent(ApolloIcon);

    expect(icon.props('icon')).toBe('chevron-down');

    await detailsButton.trigger('click');
    await nextTick();
    expect(wrapper.vm.showDetails).toBe(true);
    expect(
      wrapper
        .find('button.details-button')
        .findComponent(ApolloIcon)
        .props('icon')
    ).toBe('chevron-up');
  });

  it('hides showDetails button when account is not HQ', async () => {
    wrapper = createWrapper({ isHQ: false });

    const detailsButton = wrapper.find('button.details-button');
    expect(detailsButton.exists()).toBe(false);
  });

  it('shows loader and hides details button & AggregatedCards when loading', () => {
    wrapper = createWrapper({ isLoading: true });

    expect(wrapper.findComponent(BBLoader).exists()).toBe(true);
    expect(wrapper.find('button.details-button').exists()).toBe(false);
    expect(wrapper.findComponent(AggregatedCards).exists()).toBe(false);
  });

  it('fetches data on mount and renders AggregatedCards', async () => {
    setupIntegrationsAuthAxiosGet({
      'campaigns/*/aggregate-metrics': {
        campaign: {
          id: 127,
          name: 'test',
        },
        totals: {
          all_time_enrollments: 0,
          in_campaign: 0,
          total_goal: 0,
          total_alternative_exit: 0,
          skipped: 0,
        },
      },
      'campaigns/*/aggregate-metrics/subaccounts': {
        subaccounts: [],
        metadata: {
          total: 0,
          limit: 10,
          current_page: 1,
          last_page: 1,
        },
      },
    });

    const wrapper = createWrapper();

    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith(
      'campaigns/127/aggregate-metrics'
    );
    expect(authAxios.get).toHaveBeenCalledWith(
      'campaigns/127/aggregate-metrics/subaccounts',
      {
        params: {
          page: 1,
          limit: 10,
          search: '',
          sort: 'campaign_updated_at_desc',
        },
      }
    );
    expect(wrapper.vm.aggregatedStats).toEqual({
      campaign: {
        id: 127,
        name: 'test',
      },
      totals: {
        all_time_enrollments: 0,
        in_campaign: 0,
        total_goal: 0,
        total_alternative_exit: 0,
        skipped: 0,
      },
    });
    expect(wrapper.vm.subaccountsData).toEqual({
      subaccounts: [],
      metadata: {
        total: 0,
        limit: 10,
        current_page: 1,
        last_page: 1,
      },
    });
    expect(wrapper.findComponent({ name: 'AggregatedCards' }).exists()).toBe(
      true
    );
  });
  it('shows aggregate table, per page limit selector and pagination when show details is true', async () => {
    wrapper = createWrapper();
    wrapper.setData({
      showDetails: true,
      isLoading: false,
      searchLoading: false,
      perPage: 5,
      totalItems: 10,
    });
    await nextTick();

    expect(wrapper.findComponent(BBLoader).exists()).toBe(false);
    expect(wrapper.find('button.details-button').exists()).toBe(true);
    expect(wrapper.findComponent(AggregatedCards).exists()).toBe(true);
    expect(wrapper.findComponent(PerPageLimit).exists()).toBe(true);
    expect(wrapper.find('[data-test-pagination]').exists()).toBe(true);
  });

  it('calls fetchAggregatedStats when searchQuery changes', async () => {
    wrapper = createWrapper();
    const fetchSpy = jest.spyOn(wrapper.vm, 'fetchAggregatedStats');

    await wrapper.setData({ searchQuery: 'test name' });
    await nextTick();

    expect(fetchSpy).toHaveBeenCalledWith('search-change');
  });

  describe('Badge display and text content', () => {
    it('displays badge when isHQ is true', () => {
      wrapper = createWrapper({ isHQ: true });

      const badge = wrapper.find('.badge');
      expect(badge.exists()).toBe(true);
    });

    it('does not display badge when isHQ is false', () => {
      wrapper = createWrapper({ isHQ: false });

      const badge = wrapper.find('.badge');
      expect(badge.exists()).toBe(false);
    });

    it('displays singular text for 1 synced child account', () => {
      wrapper = createWrapper({
        isHQ: true,
        countOfSyncedChildAccounts: 1,
      });

      const badge = wrapper.find('.badge');
      expect(badge.text()).toBe('1 synced child account');
    });

    it('displays plural text for 0 synced child accounts', () => {
      wrapper = createWrapper({
        isHQ: true,
        countOfSyncedChildAccounts: 0,
      });

      const badge = wrapper.find('.badge');
      expect(badge.text()).toBe('0 synced child accounts');
    });

    it('displays plural text for multiple synced child accounts', () => {
      wrapper = createWrapper({
        isHQ: true,
        countOfSyncedChildAccounts: 5,
      });

      const badge = wrapper.find('.badge');
      expect(badge.text()).toBe('5 synced child accounts');
    });
  });
});
