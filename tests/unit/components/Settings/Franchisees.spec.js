import { mount } from '@vue/test-utils';
import Franchisees from '@/components/Settings/Franchisees.vue';
import NewFranchisee from '@/components/Settings/NewFranchisee.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import authAxios from '@/api/AuthAxios';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';
import flushPromises from 'flush-promises';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));
const franchiseesMocks = () =>
  createDefaultMocks(
    {
      state: {
        user: {
          current_account: {
            active_vendors: [],
            is_child: false,
            franchise: true,
            pivot: { permission: 'admin' },
          },
          is_super: true,
        },
      },
      getters: { isStaff: true },
    },
    { $isGrowthHubActive: false }
  );

describe('Franchisees.vue', () => {
  const mockFranchisees = [
    {
      id: 1,
      name: 'Test Franchisee 1',
      site_id: '12345',
      confirmed: true,
      sms: true,
    },
    {
      id: 2,
      name: 'Test Franchisee 2',
      site_id: '67890',
      confirmed: false,
      sms: false,
    },
  ];

  it('Renders with "Child Account Management" header', async () => {
    const wrapper = mount(Franchisees, {
      ...franchiseesMocks(),
    });

    await nextTick();
    expect(wrapper.text()).toContain('Child Account Management');
  });

  it('shows Options loading only on the child row matching switchLoadingAccountId', async () => {
    const wrapper = mount(Franchisees, {
      ...franchiseesMocks(),
    });

    await wrapper.setData({
      franchisees: mockFranchisees,
      turfLoading: false,
      switchLoadingAccountId: 1,
    });
    await nextTick();

    const optionsButtons = wrapper.findAllComponents(ApolloButton);
    const rowButtons = optionsButtons.slice(1);
    expect(rowButtons).toHaveLength(2);
    expect(rowButtons[0].props('loading')).toBe(true);
    expect(rowButtons[1].props('loading')).toBeFalsy();
  });

  describe('xpl-badge integration tests', () => {
    it('renders success badge for Active Sync status when confirmed is true', async () => {
      const wrapper = mount(Franchisees, {
        ...franchiseesMocks(),
      });

      await wrapper.setData({
        franchisees: mockFranchisees,
        turfLoading: false,
      });
      await nextTick();

      // Check for the Active Sync Badge using data-test-id
      const activeSyncBadge = wrapper.find(
        '[data-test-id="badge-active-sync"]'
      );
      expect(activeSyncBadge.exists()).toBe(true);
      expect(activeSyncBadge.text().trim()).toBe('Active Sync');
    });

    it('renders error badge for Not Synced status when confirmed is false', async () => {
      const wrapper = mount(Franchisees, {
        ...franchiseesMocks(),
      });

      await wrapper.setData({
        franchisees: mockFranchisees,
        turfLoading: false,
      });
      await nextTick();

      // Check for the Not Synced Badge using data-test-id
      const notSyncedBadge = wrapper.find('[data-test-id="badge-not-synced"]');
      expect(notSyncedBadge.exists()).toBe(true);
      expect(notSyncedBadge.text().trim()).toBe('Not Synced');
    });

    it('renders success badge for SMS Enabled status when sms is true', async () => {
      const wrapper = mount(Franchisees, {
        ...franchiseesMocks(),
      });

      await wrapper.setData({
        franchisees: mockFranchisees,
        turfLoading: false,
      });
      await nextTick();

      // Check for the SMS Enabled Badge using data-test-id
      const smsEnabledBadge = wrapper.find(
        '[data-test-id="badge-sms-enabled"]'
      );
      expect(smsEnabledBadge.exists()).toBe(true);
      expect(smsEnabledBadge.text().trim()).toBe('SMS Enabled');
    });

    it('renders error badge for SMS Not Enabled status when sms is false', async () => {
      const wrapper = mount(Franchisees, {
        ...franchiseesMocks(),
      });

      await wrapper.setData({
        franchisees: mockFranchisees,
        turfLoading: false,
      });
      await nextTick();

      // Check for the SMS Not Enabled Badge using data-test-id
      const smsNotEnabledBadge = wrapper.find(
        '[data-test-id="badge-sms-not-enabled"]'
      );
      expect(smsNotEnabledBadge.exists()).toBe(true);
      expect(smsNotEnabledBadge.text().trim()).toBe('SMS Not Enabled');
    });

    it('does not render Active Sync badge when confirmed is false', async () => {
      const wrapper = mount(Franchisees, {
        ...franchiseesMocks(),
      });

      // Set up a franchisee with confirmed=false
      const unconfirmedFranchisee = {
        id: 3,
        name: 'Unconfirmed Franchisee',
        site_id: '54321',
        confirmed: false,
        sms: true,
      };

      await wrapper.setData({
        franchisees: [unconfirmedFranchisee],
        turfLoading: false,
      });
      await nextTick();

      // Verify Active Sync badge is not present
      expect(wrapper.find('[data-test-id="badge-active-sync"]').exists()).toBe(
        false
      );

      // But Not Synced badge should be present
      const notSyncedBadge = wrapper.find('[data-test-id="badge-not-synced"]');
      expect(notSyncedBadge.exists()).toBe(true);
      expect(notSyncedBadge.text().trim()).toBe('Not Synced');
    });

    it('does not render Not Synced badge when confirmed is true', async () => {
      const wrapper = mount(Franchisees, {
        ...franchiseesMocks(),
      });

      // Set up a franchisee with confirmed=true
      const confirmedFranchisee = {
        id: 4,
        name: 'Confirmed Franchisee',
        site_id: '98765',
        confirmed: true,
        sms: true,
      };

      await wrapper.setData({
        franchisees: [confirmedFranchisee],
        turfLoading: false,
      });
      await nextTick();

      // Verify Not Synced badge is not present
      expect(wrapper.find('[data-test-id="badge-not-synced"]').exists()).toBe(
        false
      );

      // But Active Sync badge should be present
      const activeSyncBadge = wrapper.find(
        '[data-test-id="badge-active-sync"]'
      );
      expect(activeSyncBadge.exists()).toBe(true);
      expect(activeSyncBadge.text().trim()).toBe('Active Sync');
    });

    it('does not render SMS Enabled badge when sms is false', async () => {
      const wrapper = mount(Franchisees, {
        ...franchiseesMocks(),
      });

      // Set up a franchisee with sms=false
      const smsDisabledFranchisee = {
        id: 5,
        name: 'SMS Disabled Franchisee',
        site_id: '12121',
        confirmed: true,
        sms: false,
      };

      await wrapper.setData({
        franchisees: [smsDisabledFranchisee],
        turfLoading: false,
      });
      await nextTick();

      // Verify SMS Enabled badge is not present
      expect(wrapper.find('[data-test-id="badge-sms-enabled"]').exists()).toBe(
        false
      );

      // But SMS Not Enabled badge should be present
      const smsNotEnabledBadge = wrapper.find(
        '[data-test-id="badge-sms-not-enabled"]'
      );
      expect(smsNotEnabledBadge.exists()).toBe(true);
      expect(smsNotEnabledBadge.text().trim()).toBe('SMS Not Enabled');
    });

    it('does not render SMS Not Enabled badge when sms is true', async () => {
      const wrapper = mount(Franchisees, {
        ...franchiseesMocks(),
      });

      // Set up a franchisee with sms=true
      const smsEnabledFranchisee = {
        id: 6,
        name: 'SMS Enabled Franchisee',
        site_id: '67676',
        confirmed: true,
        sms: true,
      };

      await wrapper.setData({
        franchisees: [smsEnabledFranchisee],
        turfLoading: false,
      });
      await nextTick();

      // Verify SMS Not Enabled badge is not present
      expect(
        wrapper.find('[data-test-id="badge-sms-not-enabled"]').exists()
      ).toBe(false);

      // But SMS Enabled badge should be present
      const smsEnabledBadge = wrapper.find(
        '[data-test-id="badge-sms-enabled"]'
      );
      expect(smsEnabledBadge.exists()).toBe(true);
      expect(smsEnabledBadge.text().trim()).toBe('SMS Enabled');
    });
  });

  describe('integrations API coverage', () => {
    let wrapper;
    let mocksOpts;

    beforeEach(() => {
      setupIntegrationsAuthAxiosGet({
        'accounts/turf-timeline': { is_timeline_turfed: true },
      });
      setupIntegrationsAuthAxiosPost({
        'accounts/turf-timeline': { is_timeline_turfed: false },
        'accounts/set-corp-paid': { message: 'Corp paid set' },
        'accounts/franchise/footer': { message: 'Footer applied' },
        'accounts/sync-brand': { message: 'Branding synced' },
      });

      mocksOpts = franchiseesMocks();
      mocksOpts.mocks.$confirm = jest.fn().mockResolvedValue();

      wrapper = mount(Franchisees, {
        ...mocksOpts,
      });
    });

    afterEach(() => {
      resetIntegrationsAuthAxiosMocks();
      wrapper?.unmount();
    });

    it('fetches timeline turf status on create', async () => {
      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith('accounts/turf-timeline');
    });

    it('updates timeline turf status via authAxios', async () => {
      await wrapper.vm.updateTurfedTimeline(false);
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('accounts/turf-timeline', {
        is_timeline_turfed: false,
      });
    });

    it('sets corporate paid via authAxios', async () => {
      await wrapper.vm.setCorpPaid(42);
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('accounts/set-corp-paid', {
        account_id: 42,
      });
    });

    it('applies franchise footer via authAxios', async () => {
      await wrapper.setData({
        franchisees: [{ id: 7, name: 'Child', loading: false }],
      });

      await wrapper.vm.applyFooter({ id: 7, name: 'Child' });
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('accounts/franchise/footer', {
        account_id: 7,
      });
    });

    it('syncs branding via authAxios', async () => {
      await wrapper.vm.applyBranding();
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('accounts/sync-brand');
    });

    it('creates a new franchisee account via authAxios', async () => {
      setupIntegrationsAuthAxiosPost({
        'accounts/new-franchisee': { message: 'Franchisee created' },
      });

      const mocksOpts = franchiseesMocks();
      mocksOpts.mocks.$store.dispatch = jest.fn().mockResolvedValue();

      const newFranchiseeWrapper = mount(NewFranchisee, {
        ...mocksOpts,
        propsData: {
          franchise: mocksOpts.mocks.$store.state.user.current_account,
        },
      });

      await newFranchiseeWrapper.setData({
        account: {
          name: 'New Franchisee',
          website_url: 'https://example.com',
          timezone: 'America/New_York',
          type: 'Yoga',
        },
      });

      await newFranchiseeWrapper.vm.createAccount();
      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('accounts/new-franchisee', {
        name: 'New Franchisee',
        website_url: 'https://example.com',
        timezone: 'America/New_York',
        type: 'Yoga',
      });

      newFranchiseeWrapper.unmount();
    });
  });

  describe('switchAccount', () => {
    let originalLocation;

    const mountForSwitch = (featureFlags = {}) => {
      const mocksOpts = createDefaultMocks(
        {
          state: {
            user: {
              current_account: {
                active_vendors: [],
                is_child: false,
                franchise: true,
                pivot: { permission: 'admin' },
              },
              is_super: true,
            },
          },
          getters: { isStaff: true },
          featureFlags,
        },
        { $isGrowthHubActive: false }
      );
      mocksOpts.mocks.$store.dispatch = jest.fn().mockResolvedValue();
      return { wrapper: mount(Franchisees, { ...mocksOpts }), mocksOpts };
    };

    beforeEach(() => {
      originalLocation = window.location;
      delete window.location;
      window.location = { href: '' };
      setupIntegrationsAuthAxiosPost({
        'users/switch-membership': { message: 'Switched' },
      });
    });

    afterEach(() => {
      window.location = originalLocation;
      resetIntegrationsAuthAxiosMocks();
    });

    it.each([
      [false, '/dashboard', null],
      [true, '', '/42/dashboard'],
    ])(
      'multiAccountEnabled=%s navigates correctly',
      async (enabled, href, pushPath) => {
        const { wrapper, mocksOpts } = mountForSwitch(
          enabled ? { multiAccountEnabled: true } : {}
        );

        await wrapper.vm.switchAccount(42);
        await flushPromises();

        expect(window.location.href).toBe(href);
        if (pushPath) {
          expect(mocksOpts.mocks.$router.push).toHaveBeenCalledWith(pushPath);
          expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith(
            'clearAccountScopedCaches'
          );
        } else {
          expect(mocksOpts.mocks.$router.push).not.toHaveBeenCalled();
        }
        wrapper.unmount();
      }
    );
  });

  describe('timelineTurfingEnabled gate follows the context account', () => {
    it('evaluates vendor and id against the URL account, not the session account', () => {
      const mocksOpts = createDefaultMocks({
        featureFlags: { multiAccountEnabled: true },
        state: {
          user: {
            // Session account would NOT pass the gate (wrong vendor + id).
            current_account: {
              active_vendors: ['mindbody'],
              id: 5,
              is_child: false,
              franchise: true,
              pivot: { permission: 'admin' },
            },
            is_super: true,
          },
        },
        getters: {
          isStaff: true,
          // URL account passes: marianatek vendor + allowlisted id.
          contextAccount: { id: 1288, active_vendors: ['marianatek'] },
        },
      });

      const wrapper = mount(Franchisees, { ...mocksOpts });
      expect(wrapper.vm.timelineTurfingEnabled).toBe(true);
      wrapper.unmount();
    });

    it('is false when the URL account vendor/id does not match even if the session account would', () => {
      const mocksOpts = createDefaultMocks({
        featureFlags: { multiAccountEnabled: true },
        state: {
          user: {
            // Session account WOULD pass, but must not drive the gate.
            current_account: {
              active_vendors: ['marianatek'],
              id: 1288,
              is_child: false,
              franchise: true,
              pivot: { permission: 'admin' },
            },
            is_super: true,
          },
        },
        getters: {
          isStaff: true,
          contextAccount: { id: 5, active_vendors: ['mindbody'] },
        },
      });

      const wrapper = mount(Franchisees, { ...mocksOpts });
      expect(wrapper.vm.timelineTurfingEnabled).toBe(false);
      wrapper.unmount();
    });
  });
});
