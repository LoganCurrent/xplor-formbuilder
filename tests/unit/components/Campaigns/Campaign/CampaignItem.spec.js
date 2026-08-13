import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import authAxios from '@/api/AuthAxios';
import * as api from '@/api';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosDelete,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';
import CampaignItem from '@/components/Campaigns/Campaign/CampaignItem.vue';
import SMSStats from '@/components/Campaigns/Campaign/SMSStats.vue';
import ApolloPagination from '@/components/lib/ApolloPagination.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
jest.mock('@/api/AuthAxios');

jest.mock('@/api', () => {
  const actual = jest.requireActual('@/api');
  const emptySmsContactsResponse = () =>
    Promise.resolve({
      contacts: {
        data: [],
        total: 0,
        per_page: 10,
        current_page: 1,
        last_page: 1,
      },
    });
  return {
    ...actual,
    contactsCreatedSms: jest.fn(emptySmsContactsResponse),
    contactsSentSms: jest.fn(emptySmsContactsResponse),
    getCampaignItem: jest.fn((...args) => actual.getCampaignItem(...args)),
    updateCampaignItem: jest.fn((...args) =>
      actual.updateCampaignItem(...args)
    ),
  };
});

const getDefaultMountOptions = (getterOverrides = {}) => {
  const base = createDefaultMocks({
    state: {
      user: {
        current_account: {
          active_vendors: ['marianatek'],
          franchise: false,
          family: false,
          merge_tags: [
            { id: 1, label: 'First Name', identifier: 'first_name' },
            { id: 2, label: 'Last Name', identifier: 'last_name' },
          ],
        },
      },
    },
    getters: { isUIAVendor: false, ...getterOverrides },
  });
  return {
    ...base,
    global: {
      ...base.global,
    },
    data() {
      return {
        campaign_item: {
          type: 'sms',
          id: 42,
          name: 'Welcome SMS',
          turned_on_at: null,
          paused_at: null,
          created_at: '2020-01-01T00:00:00.000Z',
          updated_at: '2020-01-02T00:00:00.000Z',
          scheduled_sms: 0,
          sent_sms: 0,
          sms: {
            body: 'Hello {{ first_name }} and {{ last_name }}!',
          },
          time_rule: {
            choice: 'some_choice',
          },
          behavior_rule: {
            rule: ['some_rule'],
          },
        },
        edit_sms: true,
        campaign: {
          sync_type: '',
        },
      };
    },
  };
};

const defaultMountOptions = getDefaultMountOptions();

describe('CampaignItem.vue', () => {
  const wrapper = mount(CampaignItem, {
    ...defaultMountOptions,
  });

  afterAll(() => {
    wrapper.unmount();
  });

  it('renders personalization tags when isUIAVendor is true', async () => {
    wrapper.vm.$store.getters.isUIAVendor = true;

    await nextTick();
    const personalizations = wrapper.findAll('.personalization');

    expect(personalizations.length).toBeGreaterThan(0);
    expect(personalizations[0].text()).toContain('First Name');
    expect(personalizations[1].text()).toContain('Last Name');
  });

  it('renders "Last Instructor" and "Last visit date" when isUIAVendor is false', async () => {
    wrapper.vm.$store.getters.isUIAVendor = false;

    await nextTick();

    const lastInstructor = wrapper.find('[data-test-last-instructor]');
    const lastVisitDate = wrapper.find('[data-test-last-visit-date]');

    expect(lastInstructor.exists()).toBe(true);
    expect(lastVisitDate.exists()).toBe(true);
  });

  it('does not render "Last Instructor" and "Last visit date" when isUIAVendor is true', async () => {
    // Fresh mount so getters.isUIAVendor is true from the first render; mutating the shared
    // mock store’s getter after mount does not reliably trigger an update.
    const w = mount(CampaignItem, {
      ...getDefaultMountOptions({ isUIAVendor: true }),
    });
    await nextTick();

    expect(w.find('[data-test-last-instructor]').exists()).toBe(false);
    expect(w.find('[data-test-last-visit-date]').exists()).toBe(false);
    w.unmount();
  });

  it('renders sync label when campaign is sync with rules_only option', async () => {
    wrapper.vm.campaign.sync_type = 'rules_only';
    await nextTick();

    const syncLabel = wrapper.find('.sync-lock-cont');
    const syncRulesOnlyLabel = wrapper.find('[data-test-rules-only-sync]');
    expect(syncLabel.exists()).toBe(true);
    expect(syncRulesOnlyLabel.exists()).toBe(true);
    expect(syncRulesOnlyLabel.text()).toBe(
      'This is an HQ synced automation. Content is Locked.'
    );
  });

  describe('showStat', () => {
    it('sets show_stat to the given stat when different from current', () => {
      expect(wrapper.vm.show_stat).toBeFalsy();
      wrapper.vm.showStat('sent');
      expect(wrapper.vm.show_stat).toBe('sent');
      wrapper.vm.showStat('created');
      expect(wrapper.vm.show_stat).toBe('created');
    });

    it('sets show_stat to false when given the same stat (toggle off)', () => {
      wrapper.vm.show_stat = 'sent';
      wrapper.vm.showStat('sent');
      expect(wrapper.vm.show_stat).toBe(false);
    });

    it('renders SMSStats with :stat bound to show_stat when showing SMS stats', async () => {
      api.contactsSentSms.mockResolvedValue({
        contacts: {
          data: [],
          total: 0,
          per_page: 10,
          current_page: 1,
          last_page: 1,
        },
      });
      api.contactsCreatedSms.mockResolvedValue({
        contacts: {
          data: [],
          total: 0,
          per_page: 10,
          current_page: 1,
          last_page: 1,
        },
      });
      wrapper.vm.show_stat = 'sent';
      await nextTick();
      await flushPromises();
      const smsStats = wrapper.findComponent(SMSStats);
      expect(smsStats.exists()).toBe(true);
      expect(smsStats.props('stat')).toBe('sent');

      wrapper.vm.show_stat = 'created';
      await nextTick();
      await flushPromises();
      const smsStatsCreated = wrapper.findComponent(SMSStats);
      expect(smsStatsCreated.props('stat')).toBe('created');
    });
  });

  describe('save() task assignment payload', () => {
    const actualApi = jest.requireActual('@/api');

    beforeEach(() => {
      api.getCampaignItem.mockResolvedValue({
        campaign: { id: 1, uuid: 'c', name: 'Test', sync_type: '' },
        campaign_item: {
          id: 99,
          type: 'task',
          name: 'Task item',
          task: { name: 'Do thing', note: '' },
          time_rule: {
            choice: 'after',
            relative: 'day',
            relative_count: 1,
          },
          assigned_user: {
            type: 'user',
            uuid: '11111111-1111-1111-1111-111111111111',
            id: 42,
            first_name: 'Pat',
            last_name: 'Lee',
            email: 'pat@example.com',
          },
          turned_on_at: null,
          paused_at: null,
        },
      });
      api.updateCampaignItem.mockResolvedValue({
        message: 'Saved',
        campaign_item: { updated_at: '2020-01-03T00:00:00.000Z' },
      });
    });

    afterEach(() => {
      api.getCampaignItem.mockImplementation((...args) =>
        actualApi.getCampaignItem(...args)
      );
      api.updateCampaignItem.mockImplementation((...args) =>
        actualApi.updateCampaignItem(...args)
      );
    });

    it('sends assigned_user_id without coercing type to group when assignee is a user with uuid', async () => {
      const w = mount(CampaignItem, {
        props: { uuid: 'item-uuid' },
        ...getDefaultMountOptions(),
      });
      await flushPromises();
      w.vm.save();
      await flushPromises();
      expect(api.updateCampaignItem).toHaveBeenCalledWith(
        99,
        expect.objectContaining({
          assigned_user_id: expect.objectContaining({
            type: 'user',
            uuid: '11111111-1111-1111-1111-111111111111',
          }),
        })
      );
      w.unmount();
    });
  });
});

describe('SMSStats.vue', () => {
  const defaultMocks = createDefaultMocks();
  const smsStatsStubs = { ApolloPagination: true };
  const wrappers = [];

  afterEach(() => {
    while (wrappers.length) {
      wrappers.pop().unmount();
    }
  });

  it('calls fetchStats(1) on created and uses correct API for stat type', async () => {
    api.contactsSentSms.mockResolvedValue({
      contacts: {
        data: [],
        total: 0,
        per_page: 10,
        current_page: 1,
        last_page: 1,
      },
    });
    wrappers.push(
      mount(SMSStats, {
        props: { stat: 'sent', campaignItemId: 42 },
        mocks: defaultMocks,
        stubs: smsStatsStubs,
        global: { ...defaultMocks.global, stubs: smsStatsStubs },
      })
    );
    await flushPromises();
    expect(api.contactsSentSms).toHaveBeenCalledWith(42, 1);
  });

  it('calls contactsCreatedSms when stat is "created"', async () => {
    api.contactsCreatedSms.mockResolvedValue({
      contacts: {
        data: [],
        total: 0,
        per_page: 10,
        current_page: 1,
        last_page: 1,
      },
    });
    wrappers.push(
      mount(SMSStats, {
        props: { stat: 'created', campaignItemId: 99 },
        mocks: defaultMocks,
        stubs: smsStatsStubs,
        global: { ...defaultMocks.global, stubs: smsStatsStubs },
      })
    );
    await flushPromises();
    expect(api.contactsCreatedSms).toHaveBeenCalledWith(99, 1);
  });

  it('onPageChange calls fetchStats with the new page', async () => {
    api.contactsSentSms
      .mockResolvedValueOnce({
        contacts: {
          data: [],
          total: 15,
          per_page: 10,
          current_page: 1,
          last_page: 2,
        },
      })
      .mockResolvedValueOnce({
        contacts: {
          data: [],
          total: 15,
          per_page: 10,
          current_page: 2,
          last_page: 2,
        },
      });
    const w = mount(SMSStats, {
      props: { stat: 'sent', campaignItemId: 42 },
      mocks: defaultMocks,
      stubs: smsStatsStubs,
      global: { ...defaultMocks.global, stubs: smsStatsStubs },
    });
    wrappers.push(w);
    await nextTick();
    await flushPromises();
    expect(api.contactsSentSms).toHaveBeenCalledWith(42, 1);
    w.vm.onPageChange(2);
    await nextTick();
    expect(api.contactsSentSms).toHaveBeenCalledWith(42, 2);
  });

  it('renders ApolloPagination with correct props when contacts are loaded', async () => {
    api.contactsSentSms.mockResolvedValue({
      contacts: {
        data: [{ id: 1, uuid: 'u', email: 'e@e.com', scheduled_at: null }],
        total: 50,
        per_page: 10,
        current_page: 1,
        last_page: 5,
      },
    });
    const w = mount(SMSStats, {
      props: { stat: 'sent', campaignItemId: 42 },
      ...defaultMocks,
      stubs: smsStatsStubs,
      global: { ...defaultMocks.global, stubs: smsStatsStubs },
    });
    wrappers.push(w);
    await nextTick();
    await flushPromises();
    const pagination = w.findComponent(ApolloPagination);
    expect(pagination.exists()).toBe(true);
    expect(pagination.props('totalItems')).toBe(50);
    expect(pagination.props('rowsPerPage')).toBe(10);
    expect(pagination.props('currentPage')).toBe(1);
  });
});

describe('CampaignItem campaign item APIs via authAxios', () => {
  const mockContacts = {
    data: [{ id: 1, email: 'test@example.com' }],
    current_page: 1,
    last_page: 1,
    next_page_url: null,
    prev_page_url: null,
  };

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosPost({
      'campaigns/items/*/copy': { message: 'Item copied' },
    });
    setupIntegrationsAuthAxiosDelete({
      'campaigns/items/*': { message: 'Item deleted' },
    });
    setupIntegrationsAuthAxiosGet({
      'campaigns/items/*/contacts-created-task': { contacts: mockContacts },
    });
    global.confirm = jest.fn(() => true);
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('copies campaign item via authAxios when copyCampaignItem runs', async () => {
    const mocksOpts = createDefaultMocks();
    const w = mount(CampaignItem, {
      ...getDefaultMountOptions(),
      mocks: mocksOpts.mocks,
      global: mocksOpts.global,
    });
    w.vm.campaign = { uuid: 'campaign-uuid' };

    await w.vm.copyCampaignItem();
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('campaigns/items/42/copy');
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Item copied',
    });
    expect(mocksOpts.mocks.$router.push).toHaveBeenCalledWith(
      '/campaigns/campaign-uuid'
    );
    w.unmount();
  });

  it('deletes campaign item via authAxios when deleteCampaignItem runs', async () => {
    const mocksOpts = createDefaultMocks();
    const w = mount(CampaignItem, {
      ...getDefaultMountOptions(),
      mocks: mocksOpts.mocks,
      global: mocksOpts.global,
    });
    w.vm.campaign = { uuid: 'campaign-uuid' };

    await w.vm.deleteCampaignItem();
    await flushPromises();

    expect(authAxios.delete).toHaveBeenCalledWith('campaigns/items/42');
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Item deleted',
    });
    w.unmount();
  });

  it('loads task contacts via authAxios when fetchContactsCreatedTask runs', async () => {
    const mocksOpts = createDefaultMocks();
    const w = mount(CampaignItem, {
      ...getDefaultMountOptions(),
      mocks: mocksOpts.mocks,
      global: mocksOpts.global,
    });
    w.vm.campaign_item.id = 99;

    await w.vm.fetchContactsCreatedTask(1);
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith(
      'campaigns/items/99/contacts-created-task',
      { params: { page: 1 } }
    );
    expect(w.vm.contacts).toEqual(mockContacts);
    w.unmount();
  });
});

describe('SMSStats via authAxios', () => {
  const emptyContacts = {
    data: [],
    total: 0,
    per_page: 10,
    current_page: 1,
    last_page: 1,
  };
  const defaultMocks = createDefaultMocks();
  const smsStatsStubs = { ApolloPagination: true };

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'campaigns/items/*/contacts-created-sms': { contacts: emptyContacts },
      'campaigns/items/*/contacts-sent-sms': { contacts: emptyContacts },
    });
    api.contactsCreatedSms.mockImplementation(
      jest.requireActual('@/api').contactsCreatedSms
    );
    api.contactsSentSms.mockImplementation(
      jest.requireActual('@/api').contactsSentSms
    );
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('loads created SMS contacts via authAxios on mount', async () => {
    const w = mount(SMSStats, {
      props: { stat: 'created', campaignItemId: 99 },
      mocks: defaultMocks.mocks,
      stubs: smsStatsStubs,
      global: { ...defaultMocks.global, stubs: smsStatsStubs },
    });
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith(
      'campaigns/items/99/contacts-created-sms',
      { params: { page: 1 } }
    );
    w.unmount();
  });

  it('loads sent SMS contacts via authAxios on mount', async () => {
    const w = mount(SMSStats, {
      props: { stat: 'sent', campaignItemId: 42 },
      mocks: defaultMocks.mocks,
      stubs: smsStatsStubs,
      global: { ...defaultMocks.global, stubs: smsStatsStubs },
    });
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith(
      'campaigns/items/42/contacts-sent-sms',
      { params: { page: 1 } }
    );
    w.unmount();
  });
});
