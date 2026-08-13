import { mount } from '@vue/test-utils';
import AdminOnboarding from '@/components/Settings/AdminOnboarding';
import * as api from '@/api';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';
import authAxios from '@/api/AuthAxios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  getMemberships: jest.fn(),
}));

describe('AdminOnboarding.vue', () => {
  beforeEach(() => {
    setupIntegrationsAuthAxiosGet(
      {
        accounts: { account: { metadata: '{}' } },
        'accounts/marianatek/linked-locations': { locations: [] },
        'access-group': {
          available_groups: [
            { group_id: 2, group_name: 'test' },
            { group_id: 14, group_name: 'prod demo' },
            { group_id: 16, group_name: 'staging test' },
            { group_id: 20, group_name: 'anotha one' },
            { group_id: 21, group_name: 'HANS QA test' },
          ],
          current_access_groups: [],
        },
      },
      { mergeDefaults: true }
    );
    setupIntegrationsAuthAxiosPut({
      'accounts/contact-sync': { message: 'Multi-location Sync enabled.' },
      'accounts/1234': { message: 'Real-time enabled.' },
    });
    setupIntegrationsAuthAxiosPost({
      'access-group': { message: 'Access groups updated' },
      '/campaigns/create-all-template': { message: 'Templates created' },
    });
    api.getMemberships.mockResolvedValue({ memberships: [] });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('Renders properly ', async () => {
    const wrapper = mount(AdminOnboarding, {
      ...createDefaultMocks({
        state: {
          user: {
            current_account: {
              active_vendors: ['marianatek'],
            },
            is_super: true,
          },
        },
        getters: {
          activeVendor: 'marianatek',
        },
      }),
      propsData: {
        target_account_id: null,
        isLoadingReplication: false,
        loadingPause: false,
        realTime: false,
        accounts: [],
        account: {},
        kickOffCall: {
          date: '',
          person: '',
        },
        onboardingCall1: {
          date: '',
          person: '',
        },
        onboardingCall2: {
          date: '',
          person: '',
        },
        onboardingCall3: {
          date: '',
          person: '',
        },
        isLoadingMTDeintegration: false,
        linked_locations: [
          [
            {
              id: 48717,
              name: 'Chelsea',
            },
            {
              id: 48720,
              name: 'East Hampton',
            },
          ],
        ],
        deintegration_locations: [],
        deintegrateAllLocations: false,
      },
    });
    await wrapper.setData({
      template_access_groups: [
        { group_id: 2, group_name: 'test' },
        { group_id: 3, group_name: 'mills' },
        { group_id: 4, group_name: 'hans' },
        { group_id: 5, group_name: 'mills' },
        { group_id: 6, group_name: 'cait' },
        { group_id: 9, group_name: 'access group test' },
        { group_id: 10, group_name: 'access group test 2' },
        { group_id: 13, group_name: 'access group test 3' },
        { group_id: 14, group_name: 'prod demo' },
        { group_id: 15, group_name: 'prod demo' },
        { group_id: 16, group_name: 'staging test' },
        { group_id: 17, group_name: 'btan test' },
        { group_id: 18, group_name: 'btan test 1' },
        { group_id: 19, group_name: 'btan demo' },
        { group_id: 20, group_name: 'anotha one' },
        { group_id: 21, group_name: 'HANS QA test' },
        { group_id: 22, group_name: 'Andy group demo' },
        { group_name: 'test', group_id: 1, account_id: 3495, checked: true },
        {
          group_name: 'access group test 3',
          group_id: 11,
          account_id: 3495,
          checked: true,
        },
        {
          group_name: 'QA test',
          group_id: 12,
          account_id: 3495,
          checked: true,
        },
      ],
    });

    expect(wrapper.find('[data-test-mt-location-deintegration]').exists()).toBe(
      true
    );
    expect(
      wrapper.find('[data-test-mt-location-deintegration-button]').exists()
    ).toBe(true);
    expect(
      wrapper.find('[data-test-mt-location-deintegration-checkbox]').exists()
    ).toBe(true);
    expect(wrapper.find('[data-test-group-assignments]').exists()).toBe(true);

    expect(
      wrapper.find('[data-test-group-checkbox-label="anotha one"]').exists()
    ).toBe(true);
    expect(
      wrapper.find('[data-test-group-checkbox-label="test"]').exists()
    ).toBe(true);
    expect(
      wrapper.find('[data-test-group-checkbox-label="staging test"]').exists()
    ).toBe(true);
    expect(wrapper.find('[data-test-group-checkbox="21"]').exists()).toBe(true);
    expect(wrapper.find('[data-test-group-checkbox="14"]').exists()).toBe(true);
  });

  it('Shows Multi-location sync card when isHQ and featureFlags.multiLocationSyncToggle are true', async () => {
    const wrapper = mount(AdminOnboarding, {
      ...createDefaultMocks({
        featureFlags: { multiLocationSyncToggle: true },
        getters: { isHQ: true },
        state: {
          user: {
            current_account: {
              active_vendors: ['marianatek'],
              real_time: false,
            },
            is_super: true,
          },
        },
      }),
      propsData: {
        target_account_id: null,
        isLoadingReplication: false,
        loadingPause: false,
        realTime: false,
        accounts: [],
        account: {},
        kickOffCall: {},
        onboardingCall1: {},
        onboardingCall2: {},
        onboardingCall3: {},
        isLoadingMTDeintegration: false,
        linked_locations: [],
        deintegration_locations: [],
        deintegrateAllLocations: false,
      },
    });
    await nextTick();
    expect(wrapper.find('[data-test-multi-location-sync-card]').exists()).toBe(
      true
    );
  });

  it('Hides Multi-location sync card when isHQ is false', async () => {
    const wrapper = mount(AdminOnboarding, {
      ...createDefaultMocks({
        featureFlags: { multiLocationSyncToggle: true },
        getters: { isHQ: false },
        state: {
          user: {
            current_account: {
              active_vendors: ['marianatek'],
              real_time: false,
            },
            is_super: true,
          },
        },
      }),
      propsData: {
        target_account_id: null,
        isLoadingReplication: false,
        loadingPause: false,
        realTime: false,
        accounts: [],
        account: {},
        kickOffCall: {},
        onboardingCall1: {},
        onboardingCall2: {},
        onboardingCall3: {},
        isLoadingMTDeintegration: false,
        linked_locations: [],
        deintegration_locations: [],
        deintegrateAllLocations: false,
      },
    });
    await nextTick();
    expect(wrapper.find('[data-test-multi-location-sync-card]').exists()).toBe(
      false
    );
  });

  it('Hides Multi-location sync card when featureFlags.multiLocationSyncToggle is false', async () => {
    const wrapper = mount(AdminOnboarding, {
      ...createDefaultMocks({
        featureFlags: { multiLocationSyncToggle: false },
        getters: { isHQ: true },
        state: {
          user: {
            current_account: {
              active_vendors: ['marianatek'],
              real_time: false,
            },
            is_super: true,
          },
        },
      }),
      propsData: {
        target_account_id: null,
        isLoadingReplication: false,
        loadingPause: false,
        realTime: false,
        accounts: [],
        account: {},
        kickOffCall: {},
        onboardingCall1: {},
        onboardingCall2: {},
        onboardingCall3: {},
        isLoadingMTDeintegration: false,
        linked_locations: [],
        deintegration_locations: [],
        deintegrateAllLocations: false,
      },
    });
    await nextTick();
    expect(wrapper.find('[data-test-multi-location-sync-card]').exists()).toBe(
      false
    );
  });

  it('calls updateMultiLocationSync and shows success message when confirmed', async () => {
    const mocksOpts = createDefaultMocks({
      featureFlags: { multiLocationSyncToggle: true },
      getters: { isHQ: true, activeVendor: 'mindbody' },
      state: {
        user: {
          current_account: {
            id: 4088,
            active_vendors: ['mindbody'],
            real_time: false,
          },
          is_super: true,
        },
      },
    });

    mocksOpts.mocks.$store.dispatch = jest.fn().mockResolvedValue({});

    const wrapper = mount(AdminOnboarding, {
      ...mocksOpts,
      propsData: {
        target_account_id: null,
        isLoadingReplication: false,
        loadingPause: false,
        realTime: false,
        accounts: [],
        account: {},
        kickOffCall: {},
        onboardingCall1: {},
        onboardingCall2: {},
        onboardingCall3: {},
        isLoadingMTDeintegration: false,
        linked_locations: [],
        deintegration_locations: [],
        deintegrateAllLocations: false,
      },
    });

    await wrapper.vm.toggleMultiLocationSync(true);
    await flushPromises();

    expect(authAxios.put).toHaveBeenCalledWith('accounts/contact-sync', {
      multi_location_sync: true,
    });
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: { message: 'Multi-location Sync enabled.' },
    });
  });

  it('transformHQ calls enterpriseHelpers via authAxios', async () => {
    setupIntegrationsAuthAxiosPost({
      '/accounts/enterprise-helpers': { message: 'HQ transformed' },
    });

    const wrapper = mount(AdminOnboarding, {
      ...createDefaultMocks({
        state: {
          user: {
            current_account: {
              active_vendors: ['marianatek'],
            },
            is_super: true,
          },
        },
        getters: {
          activeVendor: 'marianatek',
        },
      }),
      propsData: {
        target_account_id: null,
        isLoadingReplication: false,
        loadingPause: false,
        realTime: false,
        accounts: [],
        account: {},
        kickOffCall: { date: '', person: '' },
        onboardingCall1: { date: '', person: '' },
        onboardingCall2: { date: '', person: '' },
        onboardingCall3: { date: '', person: '' },
        isLoadingMTDeintegration: false,
        linked_locations: [],
        deintegration_locations: [],
        deintegrateAllLocations: false,
      },
    });

    await wrapper.vm.transformHQ();
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith(
      '/accounts/enterprise-helpers',
      {
        make_franchise: true,
      }
    );
  });

  it('deintegrateLocations calls authAxios.post with selected locations', async () => {
    setupIntegrationsAuthAxiosPost({
      'accounts/marianatek/unlink-location/1234': {
        message: 'Locations deintegrated',
      },
    });

    const wrapper = mount(AdminOnboarding, {
      ...createDefaultMocks({
        state: {
          user: {
            current_account: {
              id: 1234,
              active_vendors: ['marianatek'],
            },
            is_super: true,
          },
        },
        getters: {
          activeVendor: 'marianatek',
        },
      }),
      propsData: {
        target_account_id: null,
        isLoadingReplication: false,
        loadingPause: false,
        realTime: false,
        accounts: [],
        account: {},
        kickOffCall: { date: '', person: '' },
        onboardingCall1: { date: '', person: '' },
        onboardingCall2: { date: '', person: '' },
        onboardingCall3: { date: '', person: '' },
        isLoadingMTDeintegration: false,
        linked_locations: [],
        deintegration_locations: [],
        deintegrateAllLocations: false,
      },
    });

    await wrapper.setData({
      linked_locations: [{ id: 48717, name: 'Chelsea' }],
      deintegration_locations: [48717],
    });

    await wrapper.vm.deintegrateLocations();
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith(
      'accounts/marianatek/unlink-location/1234',
      { location_ids: [48717] }
    );
  });

  it('updates account real-time setting when toggle is confirmed', async () => {
    const mocksOpts = createDefaultMocks({
      state: {
        user: {
          current_account: {
            id: 1234,
            active_vendors: ['marianatek'],
            real_time: false,
          },
          is_super: true,
        },
      },
      getters: { activeVendor: 'marianatek' },
    });
    mocksOpts.mocks.$confirm = jest.fn().mockResolvedValue(true);
    mocksOpts.mocks.$store.dispatch = jest.fn().mockResolvedValue({});

    const wrapper = mount(AdminOnboarding, {
      ...mocksOpts,
      propsData: {
        target_account_id: null,
        isLoadingReplication: false,
        loadingPause: false,
        realTime: false,
        accounts: [],
        account: {},
        kickOffCall: { date: '', person: '' },
        onboardingCall1: { date: '', person: '' },
        onboardingCall2: { date: '', person: '' },
        onboardingCall3: { date: '', person: '' },
        isLoadingMTDeintegration: false,
        linked_locations: [],
        deintegration_locations: [],
        deintegrateAllLocations: false,
      },
    });

    await wrapper.vm.toggleRealTime(true);
    await flushPromises();

    expect(authAxios.put).toHaveBeenCalledWith('accounts/1234', {
      real_time: true,
    });
    expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith('refreshUser');
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: { message: 'Real-time enabled.' },
    });
  });

  it('real-time confirm copy and write both follow the URL account when multiAccountEnabled is on', async () => {
    setupIntegrationsAuthAxiosPut({
      'accounts/999': { message: 'Real-time disabled.' },
    });

    const mocksOpts = createDefaultMocks({
      featureFlags: { multiAccountEnabled: true },
      state: {
        user: {
          current_account: {
            id: 1234,
            active_vendors: ['marianatek'],
            real_time: false,
          },
          is_super: true,
        },
      },
      getters: {
        activeVendor: 'marianatek',
        // URL account differs from the session account and is enabled.
        accountContextId: 999,
        contextAccount: { id: 999, real_time: true },
      },
    });
    mocksOpts.mocks.$confirm = jest.fn().mockResolvedValue(true);
    mocksOpts.mocks.$store.dispatch = jest.fn().mockResolvedValue({});

    const wrapper = mount(AdminOnboarding, {
      ...mocksOpts,
      propsData: {
        target_account_id: null,
        isLoadingReplication: false,
        loadingPause: false,
        accounts: [],
        account: {},
        kickOffCall: { date: '', person: '' },
        onboardingCall1: { date: '', person: '' },
        onboardingCall2: { date: '', person: '' },
        onboardingCall3: { date: '', person: '' },
        isLoadingMTDeintegration: false,
        linked_locations: [],
        deintegration_locations: [],
        deintegrateAllLocations: false,
      },
    });

    // Toggle reflects the URL account's enabled state, not the session account.
    expect(wrapper.vm.realTime).toBe(true);

    await wrapper.vm.toggleRealTime(false);
    await flushPromises();

    // Confirm copy describes the URL account's current (enabled) state.
    expect(mocksOpts.mocks.$confirm).toHaveBeenCalledWith(
      expect.stringContaining('Real-time is currently enabled')
    );
    // Write targets the URL account id, not the session account.
    expect(authAxios.put).toHaveBeenCalledWith('accounts/999', {
      real_time: false,
    });
    // The URL account payload is re-validated so `contextAccount` is not stale.
    expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith(
      'validateRouteAccount',
      { accountId: 999, refresh: true }
    );
  });

  it('loads campaign template groups via authAxios on mount', async () => {
    const wrapper = mount(AdminOnboarding, {
      ...createDefaultMocks({
        state: {
          user: {
            current_account: {
              id: 3495,
              active_vendors: ['marianatek'],
            },
            is_super: true,
          },
        },
        getters: { activeVendor: 'marianatek' },
      }),
      propsData: {
        target_account_id: null,
        isLoadingReplication: false,
        loadingPause: false,
        realTime: false,
        accounts: [],
        account: {},
        kickOffCall: { date: '', person: '' },
        onboardingCall1: { date: '', person: '' },
        onboardingCall2: { date: '', person: '' },
        onboardingCall3: { date: '', person: '' },
        isLoadingMTDeintegration: false,
        linked_locations: [],
        deintegration_locations: [],
        deintegrateAllLocations: false,
      },
    });

    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith('access-group');
    expect(wrapper.vm.template_access_groups).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ group_id: 2, group_name: 'test' }),
      ])
    );
    expect(wrapper.vm.template_access_groups_all).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ group_id: 2, group_name: 'test' }),
      ])
    );
  });

  it('updates template access groups via authAxios when Save is clicked', async () => {
    const mocksOpts = createDefaultMocks({
      state: {
        user: {
          current_account: {
            id: 3495,
            active_vendors: ['marianatek'],
          },
          is_super: true,
        },
      },
      getters: { activeVendor: 'marianatek' },
    });

    const wrapper = mount(AdminOnboarding, {
      ...mocksOpts,
      propsData: {
        target_account_id: null,
        isLoadingReplication: false,
        loadingPause: false,
        realTime: false,
        accounts: [],
        account: {},
        kickOffCall: { date: '', person: '' },
        onboardingCall1: { date: '', person: '' },
        onboardingCall2: { date: '', person: '' },
        onboardingCall3: { date: '', person: '' },
        isLoadingMTDeintegration: false,
        linked_locations: [],
        deintegration_locations: [],
        deintegrateAllLocations: false,
      },
    });

    await flushPromises();

    await wrapper.setData({
      template_access_groups: [
        { group_id: 2, group_name: 'test', checked: true },
        { group_id: 14, group_name: 'prod demo', checked: false },
      ],
    });

    const saveButton = wrapper
      .findAllComponents({ name: 'ApolloButton' })
      .find((button) => button.text() === 'Save');
    await saveButton.trigger('click');
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('access-group', {
      campaign_template_access_group_ids: [2],
    });
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: { message: 'Access groups updated' },
    });
  });

  it('creates all campaign templates via authAxios when Create Campaigns is clicked', async () => {
    const mocksOpts = createDefaultMocks({
      state: {
        user: {
          current_account: {
            id: 3495,
            active_vendors: ['marianatek'],
          },
          is_super: true,
        },
      },
      getters: { activeVendor: 'marianatek' },
    });

    const wrapper = mount(AdminOnboarding, {
      ...mocksOpts,
      propsData: {
        target_account_id: null,
        isLoadingReplication: false,
        loadingPause: false,
        realTime: false,
        accounts: [],
        account: {},
        kickOffCall: { date: '', person: '' },
        onboardingCall1: { date: '', person: '' },
        onboardingCall2: { date: '', person: '' },
        onboardingCall3: { date: '', person: '' },
        isLoadingMTDeintegration: false,
        linked_locations: [],
        deintegration_locations: [],
        deintegrateAllLocations: false,
      },
    });

    await flushPromises();

    await wrapper.setData({
      template_access_groups_all: [
        { group_id: 20, group_name: 'anotha one', checked: true },
        { group_id: 21, group_name: 'HANS QA test', checked: false },
      ],
    });

    const createButton = wrapper
      .findAllComponents({ name: 'ApolloButton' })
      .find((button) => button.text() === 'Create Campaigns');
    await createButton.trigger('click');
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith(
      '/campaigns/create-all-template',
      {
        group_id: [20],
        account_id: 3495,
      }
    );
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: { message: 'Templates created' },
    });
  });

  it('replicates campaigns via authAxios when Replicate Campaigns is clicked', async () => {
    setupIntegrationsAuthAxiosPost({
      'access-group': { message: 'Access groups updated' },
      '/campaigns/create-all-template': { message: 'Templates created' },
      'campaigns/account-replicate': { message: 'Replication queued' },
    });

    const mocksOpts = createDefaultMocks({
      state: {
        user: {
          current_account: { id: 3495, active_vendors: ['marianatek'] },
          is_super: true,
        },
      },
      getters: { activeVendor: 'marianatek' },
    });

    const wrapper = mount(AdminOnboarding, {
      ...mocksOpts,
      propsData: {
        target_account_id: 999,
        isLoadingReplication: false,
        loadingPause: false,
        realTime: false,
        accounts: [],
        account: {},
        kickOffCall: { date: '', person: '' },
        onboardingCall1: { date: '', person: '' },
        onboardingCall2: { date: '', person: '' },
        onboardingCall3: { date: '', person: '' },
        isLoadingMTDeintegration: false,
        linked_locations: [],
        deintegration_locations: [],
        deintegrateAllLocations: false,
      },
    });

    const replicateButton = wrapper
      .findAllComponents({ name: 'ApolloButton' })
      .find((button) => button.text() === 'Replicate Campaigns');
    await wrapper.setData({ target_account_id: 999 });
    await replicateButton.trigger('click');
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('campaigns/account-replicate', {
      target_account_id: 999,
    });
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: { message: 'Replication queued' },
    });
    expect(wrapper.vm.isLoadingReplication).toBe(false);
  });

  it('pauses all campaigns via authAxios when pause is confirmed', async () => {
    setupIntegrationsAuthAxiosPost({
      'access-group': { message: 'Access groups updated' },
      '/campaigns/create-all-template': { message: 'Templates created' },
      'campaigns/pause-all': { message: 'All campaigns paused' },
    });

    const mocksOpts = createDefaultMocks({
      state: {
        user: {
          current_account: { id: 3495, active_vendors: ['marianatek'] },
          is_super: true,
        },
      },
      getters: { activeVendor: 'marianatek' },
    });
    mocksOpts.mocks.$confirm = jest.fn().mockResolvedValue(true);

    const wrapper = mount(AdminOnboarding, {
      ...mocksOpts,
      propsData: {
        target_account_id: null,
        isLoadingReplication: false,
        loadingPause: false,
        realTime: false,
        accounts: [],
        account: {},
        kickOffCall: { date: '', person: '' },
        onboardingCall1: { date: '', person: '' },
        onboardingCall2: { date: '', person: '' },
        onboardingCall3: { date: '', person: '' },
        isLoadingMTDeintegration: false,
        linked_locations: [],
        deintegration_locations: [],
        deintegrateAllLocations: false,
      },
    });

    await wrapper.vm.pauseAllCampaigns();
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('campaigns/pause-all', {
      account_id: 3495,
    });
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: { message: 'All campaigns paused' },
    });
    expect(wrapper.vm.loadingPause).toBe(false);
  });
});
