import { mount } from '@vue/test-utils';
import EventBus from '@/event-bus';
import CampaignStatsRefreshMixin from '@/components/Campaigns/Campaign/Stats/CampaignStatsRefreshMixin';

describe('CampaignStatsRefreshMixin', () => {
  afterEach(() => {
    EventBus.$off('campaign.change.stat_values');
  });

  it('refreshes contacts using current page and query', async () => {
    const fetchContacts = jest.fn();
    const wrapper = mount({
      template: '<div />',
      mixins: [CampaignStatsRefreshMixin],
      data() {
        return {
          contacts: { current_page: 3 },
          query: 'lisa',
        };
      },
      methods: {
        fetchContacts,
      },
    });

    EventBus.$emit('campaign.change.stat_values');

    expect(fetchContacts).toHaveBeenCalledWith(3, 'lisa');
    wrapper.unmount();
  });

  it('falls back to first page and empty query', async () => {
    const fetchContacts = jest.fn();
    const wrapper = mount({
      template: '<div />',
      mixins: [CampaignStatsRefreshMixin],
      methods: {
        fetchContacts,
      },
    });

    EventBus.$emit('campaign.change.stat_values');

    expect(fetchContacts).toHaveBeenCalledWith(0, '');
    wrapper.unmount();
  });

  it('uses contactsCurrentPage', async () => {
    const fetchContacts = jest.fn();
    const wrapper = mount({
      template: '<div />',
      mixins: [CampaignStatsRefreshMixin],
      data() {
        return {
          contacts: [{ id: 1 }],
          contactsCurrentPage: 4,
          query: '',
        };
      },
      methods: {
        fetchContacts,
      },
    });

    EventBus.$emit('campaign.change.stat_values');

    expect(fetchContacts).toHaveBeenCalledWith(4, '');
    wrapper.unmount();
  });

  it('uses page and query from event payload when provided', async () => {
    const fetchContacts = jest.fn();
    const wrapper = mount({
      template: '<div />',
      mixins: [CampaignStatsRefreshMixin],
      data() {
        return {
          contacts: { current_page: 5 },
          query: 'ignored',
        };
      },
      methods: {
        fetchContacts,
      },
    });

    EventBus.$emit('campaign.change.stat_values', {
      page: 0,
      query: '',
    });

    expect(fetchContacts).toHaveBeenCalledWith(0, '');
    wrapper.unmount();
  });

  it('removes listener on unmount', async () => {
    const fetchContacts = jest.fn();
    const wrapper = mount({
      template: '<div />',
      mixins: [CampaignStatsRefreshMixin],
      methods: {
        fetchContacts,
      },
    });

    wrapper.unmount();
    EventBus.$emit('campaign.change.stat_values');

    expect(fetchContacts).not.toHaveBeenCalled();
  });
});
