import TodaysSnapshot from '@/components/Dashboard/TodaysSnapshot/TodaysSnapshot.vue';
import { mount, shallowMount } from '@vue/test-utils';
import Vuex from 'vuex';
import authAxios from '@/api/AuthAxios';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));
const mockFilters = {
  prettyCurrency: jest.fn((val) => `$${val}`),
};

describe('TodaysSnapshot.vue', () => {
  let wrapper;
  let getters;

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'campaigns/daily-automation-conversions': { daily_goal_total: 5 },
      'campaigns/active-count': {
        active_campaigns_count: 10,
        count: 15,
      },
      'campaigns/items/sent-items-count': {
        emails: 20,
        sms: 25,
      },
      'checkout-flows/daily-revenue': { stats: { total_amount: 1000 } },
      'contacts/todays-count': { count: 15 },
    });

    getters = {
      currentUserActiveVendor: jest.fn().mockReturnValue('marianatek'),
    };
  });

  afterEach(() => {
    jest.clearAllMocks();
    resetIntegrationsAuthAxiosMocks();
  });

  const createWrapper = (shallow = false, overrideGetters = {}) => {
    const mountFn = shallow ? shallowMount : mount;
    const storeGetters = { ...getters, ...overrideGetters };

    const mockStore = new Vuex.Store({
      getters: storeGetters,
    });

    const mocksOpts = createDefaultMocks(
      {},
      {
        $filters: mockFilters,
        $store: mockStore,
      }
    );

    return mountFn(TodaysSnapshot, {
      ...mocksOpts,
    });
  };

  it('loads campaign snapshot stats via authAxios on mount', async () => {
    wrapper = createWrapper();
    await nextTick();
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith(
      'campaigns/daily-automation-conversions'
    );
    expect(authAxios.get).toHaveBeenCalledWith('campaigns/active-count');
    expect(authAxios.get).toHaveBeenCalledWith(
      'campaigns/items/sent-items-count'
    );
  });

  it('loads contacts created count via authAxios on mount', async () => {
    wrapper = createWrapper();
    await nextTick();
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith('contacts/todays-count');
    expect(wrapper.vm.contactsNum).toBe(15);
  });

  it('displays campaign snapshot KPI values from authAxios responses', async () => {
    wrapper = createWrapper();
    await flushPromises();

    const statValues = wrapper.findAll('.kpi-stat').map((w) => w.text());
    expect(statValues).toEqual(
      expect.arrayContaining(['10', '15', '5', '$1000', '20', '25'])
    );
  });

  it('properly sets data properties when API calls resolve', async () => {
    wrapper = createWrapper();
    await nextTick();
    await flushPromises();

    expect(wrapper.vm.automatedConversion).toBe(5);
    expect(wrapper.vm.activeCampaigns).toBe(10);
    expect(wrapper.vm.autoSentEmails).toBe(20);
    expect(wrapper.vm.autoSentSms).toBe(25);
    expect(wrapper.vm.contactsNum).toBe(15);
    expect(wrapper.vm.dailyRevenue).toBe(1000);
  });

  it('shows 6 KPI cards when user is from marianatek vendor', () => {
    wrapper = createWrapper();
    const cards = wrapper.findAll('.kpi-card');
    expect(cards.length).toBe(6);
  });

  it('shows 5 KPI cards when user is not from marianatek vendor', () => {
    const overrideGetters = {
      currentUserActiveVendor: jest.fn().mockReturnValue('otherVendor'),
    };

    wrapper = createWrapper(false, overrideGetters);
    const cards = wrapper.findAll('.kpi-card');
    expect(cards.length).toBe(5);

    // Should also have 5 tooltips
    const tooltips = wrapper.findAll('.kpi-name-wrapper xpl-tooltip');
    expect(tooltips.length).toBe(5);
  });

  describe('getStatValue method', () => {
    beforeEach(async () => {
      wrapper = createWrapper();
      await nextTick();
      await flushPromises();
    });

    it('returns automatedConversion value for "automated-conversion" id', () => {
      expect(wrapper.vm.getStatValue('automated-conversion')).toBe(5);
    });

    it('returns activeCampaigns value for "active-automations" id', () => {
      expect(wrapper.vm.getStatValue('active-automations')).toBe(10);
    });

    it('returns formatted dailyRevenue for "landing-page-total" id', () => {
      expect(wrapper.vm.getStatValue('landing-page-total')).toBe('$1000');
    });

    it('returns "-" for "landing-page-total" id when dailyRevenue is 0', () => {
      wrapper.vm.dailyRevenue = 0;
      expect(wrapper.vm.getStatValue('landing-page-total')).toBe('-');
    });

    it('returns autoSentEmails value for "emails-sent" id', () => {
      expect(wrapper.vm.getStatValue('emails-sent')).toBe(20);
    });

    it('returns "-" for unknown id', () => {
      expect(wrapper.vm.getStatValue('unknown-id')).toBe('-');
    });
  });

  describe('KPI tooltips', () => {
    beforeEach(async () => {
      wrapper = createWrapper();
      await nextTick();
      await flushPromises();
    });

    it('should have tooltips for each KPI card', () => {
      const tooltips = wrapper.findAll('.kpi-name-wrapper xpl-tooltip');
      expect(tooltips.length).toBe(6);
    });

    it('should have tooltip content for each KPI', () => {
      const kpis = wrapper.vm.snapshotKPIs;

      expect(kpis.find((k) => k.id === 'active-automations').tooltip).toBe(
        'The number of automated campaigns that are currently running.'
      );

      expect(kpis.find((k) => k.id === 'contacts-created').tooltip).toBe(
        'The number of new people added to your contact list today.'
      );

      expect(kpis.find((k) => k.id === 'automated-conversion').tooltip).toBe(
        'The number of people who completed an automation goal today.'
      );

      expect(kpis.find((k) => k.id === 'landing-page-total').tooltip).toBe(
        'The total amount of revenue made from your landing pages today.'
      );

      expect(kpis.find((k) => k.id === 'emails-sent').tooltip).toBe(
        'The total number of emails automatically sent to your contacts from your active campaigns today.'
      );

      expect(kpis.find((k) => k.id === 'sms-sent').tooltip).toBe(
        'The number of text messages automatically sent from your active campaigns today.'
      );
    });

    it('should have info icons for each KPI card', () => {
      const infoIcons = wrapper.findAll('.kpi-name-wrapper xpl-icon');
      expect(infoIcons.length).toBe(6);
    });

    it('should have proper name-wrapper structure for each KPI', () => {
      const nameWrappers = wrapper.findAll('.kpi-name-wrapper');
      expect(nameWrappers.length).toBe(6);

      for (let i = 0; i < nameWrappers.length; i++) {
        const w = nameWrappers.at(i);
        expect(w.find('.kpi-name').exists()).toBe(true);
        expect(w.find('xpl-tooltip').exists()).toBe(true);
        expect(w.find('xpl-icon').exists()).toBe(true);
      }
    });

    it('should have updated KPI names', () => {
      const kpis = wrapper.vm.snapshotKPIs;

      expect(kpis.find((k) => k.id === 'contacts-created').name).toBe(
        'Contacts Created'
      );
      expect(kpis.find((k) => k.id === 'automated-conversion').name).toBe(
        'Automation Conversions'
      );
      expect(kpis.find((k) => k.id === 'landing-page-total').name).toBe(
        'Landing Pages Sales Total'
      );
      expect(kpis.find((k) => k.id === 'emails-sent').name).toBe(
        'Automated Emails Sent'
      );
      expect(kpis.find((k) => k.id === 'sms-sent').name).toBe(
        'Automated SMS Sent'
      );
    });
  });
});

function flushPromises() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}
