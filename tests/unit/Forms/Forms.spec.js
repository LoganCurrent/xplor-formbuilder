import { mount } from '@vue/test-utils';
import Forms from '@/components/Forms/Forms.vue';
import moment from 'moment';
import * as api from '@/api';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
jest.mock('@/api', () => ({
  getFormsSmall: jest.fn().mockResolvedValue({ forms: { data: [] } }),
  getWaivers: jest.fn().mockResolvedValue({ waivers: { data: [] } }),
  createForm: jest.fn(),
}));

describe('Forms.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks({
      featureFlags: { archiveWaiver: false, useBridgeHub: false },
      getters: { isHQ: false },
      state: { user: { is_hq_admin: false, is_super: false } },
    });
  });

  const renderForms = (
    isGrowthHubActive = true,
    isWaiver = false,
    { useBridgeHub = false } = {}
  ) => {
    mocksOpts.mocks.$isGrowthHubActive = isGrowthHubActive;
    mocksOpts.mocks.$store.getters.featureFlags.useBridgeHub = useBridgeHub;

    return mount(Forms, {
      ...mocksOpts,
      propsData: {
        isWaiver,
      },
    });
  };

  it('Renders properly from default state', async () => {
    const wrapper = renderForms(false);
    await flushPromises();

    expect(wrapper.find('[data-test-main-header]').text()).toBe('forms');
    expect(wrapper.find('[data-test-all-forms-header-2]').text()).toBe(
      'All forms'
    );
    expect(wrapper.find('[data-test-create-form-button]').text()).toBe(
      'Create a new form'
    );
    expect(wrapper.find('[data-test-search-for-form]').exists()).toBe(true);
  });

  it('Renders properly with search input ', async () => {
    const wrapper = renderForms();
    // set search input
    const searchInput = wrapper.find('[data-test-search-for-form]');
    expect(searchInput.exists()).toBe(true);
  });

  it('Form access tags are shown for HQ synced forms ', async () => {
    const formsData = {
      current_page: 1,
      data: [
        {
          id: 11047,
          uuid: 'be5d88d1-2aaf-43a9-a959-571bb530f74a',
          name: 'HQ synced form',
          parent_form_id: 12345,
          access: 'READ_ONLY',
          updated_at: '2021-09-10 18:11:54',
          created_at: '2021-09-10 18:02:23',
        },
      ],
    };

    api.getFormsSmall.mockResolvedValueOnce({
      forms: formsData,
      ask_subdomain: false,
    });

    const wrapper = renderForms();
    await flushPromises();

    const accessTag = wrapper.find('.form-access-indicator');
    expect(accessTag.exists()).toBe(true);
    expect(accessTag.text()).toBe('HQ form - View Only');
  });

  it('Form access tags are shown for HQ synced waivers ', async () => {
    const waiversData = {
      current_page: 1,
      data: [
        {
          id: 11047,
          uuid: 'be5d88d1-2aaf-43a9-a959-571bb530f74a',
          name: 'HQ synced waiver',
          parent_form_id: 12345,
          access: 'READ_ONLY',
          updated_at: '2021-09-10 18:11:54',
          created_at: '2021-09-10 18:02:23',
        },
      ],
    };

    api.getWaivers.mockResolvedValueOnce({
      waivers: waiversData,
      ask_subdomain: false,
    });

    const wrapper = renderForms(false, true);
    await flushPromises();

    const accessTag = wrapper.find('.form-access-indicator');
    expect(accessTag.exists()).toBe(true);
    expect(accessTag.text()).toBe('HQ waiver - View Only');
  });

  it('Form access tags are shown for archived HQ synced waivers (parent_form_id persists)', async () => {
    const archivedWaiversData = {
      current_page: 1,
      data: [
        {
          id: 11047,
          uuid: 'be5d88d1-2aaf-43a9-a959-571bb530f74a',
          name: 'Archived HQ synced waiver',
          parent_form_id: 12345,
          access: 'STANDARD',
          updated_at: '2021-09-10 18:11:54',
          created_at: '2021-09-10 18:02:23',
          deleted_at: '2024-11-22T09:09:11.680Z',
        },
      ],
    };

    // Mock the initial call (when component mounts with 'all' tab)
    api.getWaivers.mockResolvedValueOnce({
      waivers: { current_page: 1, data: [] },
      ask_subdomain: false,
    });

    // Mock the second call (when switching to 'archived' tab)
    api.getWaivers.mockResolvedValueOnce({
      waivers: archivedWaiversData,
      ask_subdomain: false,
    });

    mocksOpts.mocks.$store.getters.featureFlags.archiveWaiver = true;
    const wrapper = renderForms(true, true);

    await flushPromises();
    await wrapper.setData({ selectedTab: 'archived' });
    await flushPromises();

    const accessTag = wrapper.find('.form-access-indicator');
    expect(accessTag.exists()).toBe(true);
    expect(accessTag.text()).toBe('HQ waiver');
  });

  it('shows archived status for archived forms', async () => {
    const formsData = {
      current_page: 1,
      data: [
        {
          id: 11047,
          uuid: 'be5d88d1-2aaf-43a9-a959-571bb530f74a',
          name: 'Archived Test Form',
          updated_at: '2021-09-10 18:11:54',
          created_at: '2021-09-10 18:02:23',
          deleted_at: '2024-11-22T09:09:11.680Z',
        },
      ],
    };

    api.getFormsSmall.mockResolvedValueOnce({
      forms: formsData,
      ask_subdomain: false,
    });

    const wrapper = mount(Forms, {
      ...createDefaultMocks(
        {
          featureFlags: { archiveWaiver: true },
          getters: { isHQ: true },
          state: { user: { is_hq_admin: false, is_super: false } },
        },
        {
          $isGrowthHubActive: true,
          $filters: {
            humanDateTime: (date) => moment(date).format('MMM Do Y [at] h:mma'),
          },
        }
      ),
      propsData: { isWaiver: false },
    });

    await flushPromises();

    const archivedState = wrapper.find('.state.archived');
    expect(archivedState.exists()).toBe(true);
    expect(archivedState.text()).toBe('Archived');
  });

  it('hides create button when viewing archived tab', async () => {
    mocksOpts.mocks.$store.getters.featureFlags.archiveWaiver = true;
    mocksOpts.mocks.$store.getters.isHQ = true;
    const wrapper = renderForms(true, true);

    await flushPromises();

    // Simulate selecting archived tab
    await wrapper.setData({ selectedTab: 'archived' });
    await nextTick();

    const createButton = wrapper.find('[data-test-create-form-button]');
    expect(createButton.exists()).toBe(false);
  });

  it('does not list forms where hidden is true', async () => {
    const formsData = {
      current_page: 1,
      data: [
        {
          id: 1,
          uuid: 'f4a2c8d1-903e-4b7a-a631-52d1940e3f0a',
          name: 'Visible form',
          updated_at: '2021-09-10 18:11:54',
          created_at: '2021-09-10 18:02:23',
          hidden: false,
        },
        {
          id: 2,
          uuid: '8b3e9012-6c4d-41f8-9a2e-7d156b88c402',
          name: 'Hidden form',
          updated_at: '2021-09-10 18:11:54',
          created_at: '2021-09-10 18:02:23',
          hidden: true,
        },
      ],
    };

    api.getFormsSmall.mockResolvedValueOnce({
      forms: formsData,
      ask_subdomain: false,
    });

    const wrapper = renderForms();
    await flushPromises();

    const cards = wrapper.findAll('[data-test-form-card]');
    expect(cards.length).toBe(1);
    expect(cards.at(0).text()).toContain('Visible form');
    expect(cards.at(0).text()).not.toContain('Hidden form');
  });

  describe('Archived Tab', () => {
    it('shows Archived tab when canArchive is true (waiver + feature flag + HQ user)', async () => {
      mocksOpts.mocks.$store.getters.featureFlags.archiveWaiver = true;
      mocksOpts.mocks.$store.getters.isHQ = true;

      const wrapper = renderForms(true, true);

      await flushPromises();

      expect(wrapper.html()).toContain('Archived');
      expect(wrapper.html()).toContain('All waivers');
    });

    it('shows Archived tab for non-HQ, non-super users when the feature flag is on', async () => {
      mocksOpts.mocks.$store.getters.featureFlags.archiveWaiver = true;
      mocksOpts.mocks.$store.getters.isHQ = false;
      mocksOpts.mocks.$store.state.user.is_hq_admin = false;
      mocksOpts.mocks.$store.state.user.is_super = false;

      const wrapper = renderForms(true, true);

      await flushPromises();

      expect(wrapper.html()).toContain('Archived');
    });

    it('hides Archived tab when the feature flag is off', async () => {
      mocksOpts.mocks.$store.getters.featureFlags.archiveWaiver = false;
      mocksOpts.mocks.$store.getters.isHQ = true;
      mocksOpts.mocks.$store.state.user.is_super = true;

      const wrapper = renderForms(true, true);

      await flushPromises();

      expect(wrapper.find('[data-test-all-forms-header-2]').exists()).toBe(
        true
      );
      expect(wrapper.html()).not.toContain('Archived');
    });
  });

  describe('useBridgeHub bridge layout', () => {
    it('renders Published/Draft tabs and hides legacy All sidebar', async () => {
      const wrapper = renderForms(true, false, { useBridgeHub: true });
      await flushPromises();

      expect(wrapper.find('[data-test-main-header]').exists()).toBe(false);
      expect(wrapper.find('[data-test-forms-tabs]').exists()).toBe(true);
      expect(wrapper.html()).toContain('Published');
      expect(wrapper.html()).toContain('Draft');
      expect(wrapper.html()).not.toContain('All forms');
    });

    it('shows create button on published and draft tabs, not archived', async () => {
      mocksOpts.mocks.$store.getters.featureFlags.archiveWaiver = true;
      mocksOpts.mocks.$store.getters.isHQ = true;

      const wrapper = renderForms(true, false, { useBridgeHub: true });
      await flushPromises();

      expect(wrapper.find('[data-test-create-form-button]').exists()).toBe(
        true
      );

      await wrapper.setData({ bridgeSelectedTab: 'draft' });
      await nextTick();

      expect(wrapper.find('[data-test-create-form-button]').exists()).toBe(
        true
      );
      expect(wrapper.find('[data-test-create-form-button]').text()).toBe(
        'Create a new form'
      );

      await wrapper.setData({ bridgeSelectedTab: 'archived' });
      await nextTick();

      expect(wrapper.find('[data-test-create-form-button]').exists()).toBe(
        false
      );
    });

    it('filters forms by published and draft tabs after search', async () => {
      const formsData = {
        current_page: 1,
        data: [
          {
            id: 1,
            uuid: 'published-1',
            name: 'Published form',
            published: true,
            hidden: false,
            updated_at: '2021-09-10 18:11:54',
            created_at: '2021-09-10 18:02:23',
          },
          {
            id: 2,
            uuid: 'draft-1',
            name: 'Draft form',
            published: false,
            hidden: false,
            updated_at: '2021-09-10 18:11:54',
            created_at: '2021-09-10 18:02:23',
          },
        ],
      };

      api.getFormsSmall.mockResolvedValueOnce({
        forms: formsData,
        ask_subdomain: false,
      });

      const wrapper = renderForms(true, false, { useBridgeHub: true });
      await flushPromises();

      let cards = wrapper.findAll('[data-test-form-card]');
      expect(cards.length).toBe(1);
      expect(cards.at(0).text()).toContain('Published form');

      await wrapper.setData({ bridgeSelectedTab: 'draft', query: 'draft' });
      await nextTick();

      cards = wrapper.findAll('[data-test-form-card]');
      expect(cards.length).toBe(1);
      expect(cards.at(0).text()).toContain('Draft form');
    });

    it('uses legacy All tab when useBridgeHub is null', async () => {
      mocksOpts.mocks.$store.getters.featureFlags.useBridgeHub = null;
      const wrapper = renderForms(true, false);
      await flushPromises();

      expect(wrapper.find('[data-test-all-forms-header-2]').text()).toBe(
        'All forms'
      );
      expect(wrapper.find('[data-test-forms-tabs]').exists()).toBe(false);
    });
  });
});
