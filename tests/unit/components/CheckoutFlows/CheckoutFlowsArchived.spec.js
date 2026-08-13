import { mount } from '@vue/test-utils';
import CheckoutFlowsArchived from '@/components/CheckoutFlows/CheckoutFlowsArchived.vue';
import { createDefaultMocks } from 'tests/test-helpers';
describe('CheckoutFlowsArchived.vue', () => {
  const mockArchivedFlows = [
    {
      id: 1,
      uuid: 'archived-uuid-1',
      name: 'Archived Landing Page 1',
      deleted_at: '2024-01-15T10:00:00Z',
      purchases: 10,
      parent_checkoutflow_id: null,
      access: 'STANDARD',
    },
    {
      id: 2,
      uuid: 'archived-uuid-2',
      name: 'Archived HQ Synced Page',
      deleted_at: '2024-01-20T15:30:00Z',
      purchases: 25,
      parent_checkoutflow_id: 123,
      access: 'READ_ONLY',
    },
    {
      id: 3,
      uuid: 'archived-uuid-3',
      name: 'Another Archived Page',
      deleted_at: '2024-02-01T08:00:00Z',
      purchases: 0,
      parent_checkoutflow_id: null,
      access: 'STANDARD',
    },
  ];

  const createWrapper = (archivedFlows = mockArchivedFlows) => {
    const mocksOpts = createDefaultMocks(
      {},
      {
        $filters: {
          prettyNumber: (num) => num.toLocaleString(),
          prettyCurrency: (amount) => `$${amount}`,
          humanDateTime: (date) => new Date(date).toLocaleDateString(),
        },
      }
    );
    const stubs = ['ApolloInput'];
    return mount(CheckoutFlowsArchived, {
      propsData: {
        archivedFlows,
      },
      ...mocksOpts,
      stubs, // Vue 2
      global: { ...mocksOpts.global, stubs }, // Vue 3
    });
  };

  it('renders the component with archived flows', () => {
    const wrapper = createWrapper();
    expect(wrapper.find('.page-header').text()).toBe(
      'Archived Landing Pages'
    );
    expect(wrapper.findAll('.v2__card')).toHaveLength(3);
  });

  it('displays archived landing page names correctly', () => {
    const wrapper = createWrapper();
    const cards = wrapper.findAll('.v2__card');

    expect(cards.at(0).find('.lp-name').text()).toBe('Archived Landing Page 1');
    expect(cards.at(1).find('.lp-name').text()).toBe('Archived HQ Synced Page');
    expect(cards.at(2).find('.lp-name').text()).toBe('Another Archived Page');
  });

  it('displays archived status and date for each flow', () => {
    const wrapper = createWrapper();
    const cards = wrapper.findAll('.v2__card');

    for (let i = 0; i < cards.length; i++) {
      const card = cards.at(i);
      expect(card.find('.state.archived').exists()).toBe(true);
      expect(card.find('.state.archived').text()).toBe('Archived');
      expect(card.find('.display-caption.subdued').exists()).toBe(true);
      expect(card.find('.display-caption.subdued').text()).toContain(
        'Archived on'
      );
    }
  });

  it('displays HQ landing page indicator for synced pages', () => {
    const wrapper = createWrapper();
    const cards = wrapper.findAll('.v2__card');

    // First card - no parent
    expect(cards.at(0).find('.access-indicator').exists()).toBe(false);

    // Second card - has parent with READ_ONLY access
    expect(cards.at(1).find('.access-indicator').exists()).toBe(true);
    expect(cards.at(1).find('.access-indicator').text()).toBe(
      'HQ Landing Page - View Only'
    );

    // Third card - no parent
    expect(cards.at(2).find('.access-indicator').exists()).toBe(false);
  });

  it('displays HQ landing page indicator without "View Only" for non-READ_ONLY access', () => {
    const customFlows = [
      {
        id: 1,
        uuid: 'archived-uuid-1',
        name: 'Synced Page',
        deleted_at: '2024-01-15T10:00:00Z',
        purchases: 10,
        parent_checkoutflow_id: 123,
        access: 'STANDARD',
      },
    ];
    const wrapper = createWrapper(customFlows);

    expect(wrapper.find('.access-indicator').exists()).toBe(true);
    expect(wrapper.find('.access-indicator').text()).toBe('HQ Landing Page');
  });

  it('displays purchase count correctly', () => {
    const wrapper = createWrapper();
    const cards = wrapper.findAll('.v2__card');

    expect(cards.at(0).find('.stats .in').text()).toBe('10');
    expect(cards.at(1).find('.stats .in').text()).toBe('25');
    expect(cards.at(2).find('.stats .in').text()).toBe('—');
  });

  it('navigates to the landing page detail when name is clicked', async () => {
    const wrapper = createWrapper();
    const firstCard = wrapper.findAll('.v2__card').at(0);

    await firstCard.find('.name').trigger('click');

    expect(wrapper.vm.$router.push).toHaveBeenCalledWith(
      '/apps/landing-pages/archived-uuid-1'
    );
  });

  it('shows search input only when there are archived flows', () => {
    const wrapper = createWrapper();
    expect(wrapper.findComponent({ name: 'ApolloInput' }).exists()).toBe(true);

    const emptyWrapper = createWrapper([]);
    expect(emptyWrapper.findComponent({ name: 'ApolloInput' }).exists()).toBe(
      false
    );
  });

  it('filters archived flows based on search query', async () => {
    const wrapper = createWrapper();

    expect(wrapper.vm.filteredFlows).toHaveLength(3);

    await wrapper.setData({ query: 'HQ Synced' });
    expect(wrapper.vm.filteredFlows).toHaveLength(1);
    expect(wrapper.vm.filteredFlows[0].name).toBe('Archived HQ Synced Page');

    await wrapper.setData({ query: 'Archived' });
    expect(wrapper.vm.filteredFlows).toHaveLength(3);

    await wrapper.setData({ query: 'Landing' });
    expect(wrapper.vm.filteredFlows).toHaveLength(1);
    expect(wrapper.vm.filteredFlows[0].name).toBe('Archived Landing Page 1');
  });

  it('search query is case insensitive', async () => {
    const wrapper = createWrapper();

    await wrapper.setData({ query: 'ARCHIVED' });
    expect(wrapper.vm.filteredFlows).toHaveLength(3);

    await wrapper.setData({ query: 'hq synced' });
    expect(wrapper.vm.filteredFlows).toHaveLength(1);
  });

  it('renders empty state when no archived flows exist', () => {
    const wrapper = createWrapper([]);

    expect(wrapper.find('.page-header').text()).toBe(
      'Archived Landing Pages'
    );
    expect(wrapper.findAll('.v2__card')).toHaveLength(0);
  });

  it('displays archived icon for all flows', () => {
    const wrapper = createWrapper();
    const cards = wrapper.findAll('.v2__card');

    for (let i = 0; i < cards.length; i++) {
      const card = cards.at(i);
      const statusImg = card.find('.status-img');
      expect(statusImg.exists()).toBe(true);
      expect(statusImg.attributes('src')).toContain('archived.svg');
    }
  });

  it('should have .access-indicator class on element', () => {
    const wrapper = createWrapper();
    const accessIndicator = wrapper.find('.access-indicator');

    expect(accessIndicator.exists()).toBe(true);
    expect(accessIndicator.classes()).toContain('access-indicator');
  });
});
