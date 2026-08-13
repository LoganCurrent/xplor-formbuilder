import { mount } from '@vue/test-utils';
import Snapshots from '@/components/Dashboard/Snapshots/Snapshots.vue';
import LandingPagesDetail from '@/components/Dashboard/Snapshots/details/LandingPagesDetail.vue';
import AutomationConversionsDetail from '@/components/Dashboard/Snapshots/details/AutomationConversionsDetail.vue';
import ActiveHqSyncedAutomationsDetail from '@/components/Dashboard/Snapshots/details/ActiveHqSyncedAutomationsDetail.vue';
import authAxios from '@/api/AuthAxios';
import flushPromises from 'flush-promises';
import { createDefaultMocks, findWrapperMatching } from 'tests/test-helpers';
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

const snapshotsGetRoutes = {
  'v2/accounts/contacts/count': { data: { total_todays_contacts_count: 0 } },
  'v2/campaigns/synced-automations-count': {
    total_active_synced_campaigns: 0,
  },
  'checkout-flows/child-accounts-total-daily-sales': {
    stats: { total_amount: 0 },
  },
  'v2/campaigns/child-accounts-conversions-total-sum': {
    total_conversion_count: 0,
  },
};

describe('Snapshots.vue', () => {
  let wrapper;

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet(snapshotsGetRoutes, { mergeDefaults: true });

    const mocksOpts = createDefaultMocks({}, { $filters: mockFilters });
    wrapper = mount(Snapshots, {
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        stubs: {
          'xpl-tooltip': true,
          'xpl-icon': true,
          ContactsCreatedDetail: true,
          LandingPagesDetail: true,
          AutomationConversionsDetail: true,
          ActiveHqSyncedAutomationsDetail: true,
        },
      },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    wrapper.unmount();
  });

  it('loads contacts count via authAxios on mount', async () => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet(
      {
        ...snapshotsGetRoutes,
        'v2/accounts/contacts/count': {
          data: { total_todays_contacts_count: 42 },
        },
      },
      { mergeDefaults: true }
    );

    const mocksOpts = createDefaultMocks({}, { $filters: mockFilters });
    const contactsWrapper = mount(Snapshots, {
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        stubs: {
          'xpl-tooltip': true,
          'xpl-icon': true,
          ContactsCreatedDetail: true,
          LandingPagesDetail: true,
          AutomationConversionsDetail: true,
          ActiveHqSyncedAutomationsDetail: true,
        },
      },
    });

    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith('v2/accounts/contacts/count');
    expect(contactsWrapper.vm.contactsNum).toBe(42);
    contactsWrapper.unmount();
  });

  it('renders all KPI cards correctly', () => {
    const kpiCards = wrapper.findAll('.kpi-card');
    expect(kpiCards.length).toBe(4);

    const expectedNames = [
      'Contacts Created',
      'Landing Page Sales',
      'Automation Conversions',
      'Active HQ-Synced Automations',
    ];

    for (let i = 0; i < kpiCards.length; i++) {
      const card = kpiCards.at(i);
      const nameElement = card.find('.kpi-name');
      expect(nameElement.text()).toBe(expectedNames[i]);
    }
  });

  it('displays correct stat values for each KPI', async () => {
    wrapper.vm.contactsNum = 25;
    wrapper.vm.landingNum = 10;
    wrapper.vm.automationConversionsNum = 8;
    wrapper.vm.activeHQsyncAutomationsNum = 5;
    await nextTick();

    const kpiCards = wrapper.findAll('.kpi-card');
    const statElements = [];
    for (let i = 0; i < kpiCards.length; i++) {
      statElements.push(kpiCards.at(i).find('.kpi-stat'));
    }

    expect(statElements[0].text()).toBe('25');
    expect(statElements[1].text()).toBe('$10');
    expect(statElements[2].text()).toBe('8');
    expect(statElements[3].text()).toBe('5');
  });

  it('toggles expand/collapse when clicking expand arrow', async () => {
    const expandArrow = wrapper.find('.expand-arrow');

    expect(wrapper.vm.expandedKPI).toBe(null);
    expect(wrapper.find('.expanded-container.show').exists()).toBe(false);

    await expandArrow.trigger('click');
    expect(wrapper.vm.expandedKPI).toBe('contacts-created');
    expect(wrapper.find('.expanded-container.show').exists()).toBe(true);

    await expandArrow.trigger('click');
    expect(wrapper.vm.expandedKPI).toBe(null);
    expect(wrapper.find('.expanded-container.show').exists()).toBe(false);
  });

  it('returns correct detail component for each KPI', () => {
    const testCases = [
      { id: 'contacts-created', expected: 'ContactsCreatedDetail' },
      { id: 'landing-pages', expected: 'LandingPagesDetail' },
      { id: 'automation-conversions', expected: 'AutomationConversionsDetail' },
      {
        id: 'active-hq-synced-automations',
        expected: 'ActiveHqSyncedAutomationsDetail',
      },
    ];

    testCases.forEach(({ id, expected }) => {
      expect(wrapper.vm.getDetailComponent(id)).toBe(expected);
    });

    expect(wrapper.vm.getDetailComponent('unknown')).toBe(null);
  });

  it('displays expanded container with correct component when KPI is expanded', async () => {
    wrapper.vm.expandedKPI = 'landing-pages';
    await nextTick();

    const expandedContainer = wrapper.find('.expanded-container.show');
    expect(expandedContainer.exists()).toBe(true);

    const dynamicComponent =
      expandedContainer.findComponent(LandingPagesDetail);
    expect(dynamicComponent.exists()).toBe(true);
    expect(dynamicComponent.attributes('kpi-id')).toBe('landing-pages');
  });

  it('renders ActiveHqSyncedAutomationsDetail component correctly', () => {
    const kpiCards = wrapper.findAll('.kpi-card');
    const automationConversionsCard = findWrapperMatching(kpiCards, (card) =>
      card.text().includes('Active HQ-Synced Automations')
    );
    expect(automationConversionsCard).toBeTruthy();
  });

  it('renders Automation Conversions KPI card', () => {
    const kpiCards = wrapper.findAll('.kpi-card');
    const automationConversionsCard = findWrapperMatching(kpiCards, (card) =>
      card.text().includes('Automation Conversions')
    );
    expect(automationConversionsCard).toBeTruthy();
  });

  it('renders correct count of active HQ-Synced Automations', async () => {
    wrapper.vm.activeHQsyncAutomationsNum = 25;
    await nextTick();

    const kpiCards = wrapper.findAll('.kpi-card');
    const automationConversionsCard = findWrapperMatching(kpiCards, (card) =>
      card.text().includes('Active HQ-Synced Automations')
    );
    expect(automationConversionsCard.find('.kpi-stat').text()).toContain('25');
  });

  it('renders expanded table with ActiveHqSyncedAutomationsDetail component', async () => {
    wrapper.vm.expandedKPI = 'active-hq-synced-automations';
    await nextTick();

    const expandedContainer = wrapper.find('.expanded-container.show');
    expect(expandedContainer.exists()).toBe(true);

    const dynamicComponent = expandedContainer.findComponent(
      ActiveHqSyncedAutomationsDetail
    );
    expect(dynamicComponent.exists()).toBe(true);
    expect(dynamicComponent.attributes('kpi-id')).toBe(
      'active-hq-synced-automations'
    );
  });

  it('displays correct stat value for Automation Conversions KPI', async () => {
    wrapper.vm.automationConversionsNum = 42;
    await nextTick();
    const kpiCards = wrapper.findAll('.kpi-card');
    const automationConversionsCard = findWrapperMatching(kpiCards, (card) =>
      card.text().includes('Automation Conversions')
    );
    expect(automationConversionsCard.find('.kpi-stat').text()).toBe('42');
  });

  it('expands and collapses Automation Conversions KPI card', async () => {
    const kpiCards = wrapper.findAll('.kpi-card');
    const index = wrapper.vm.snapshotKPIs.findIndex(
      (kpi) => kpi.id === 'automation-conversions'
    );
    const automationConversionsArrow = kpiCards.at(index).find('.expand-arrow');

    expect(wrapper.vm.expandedKPI).toBe(null);
    await automationConversionsArrow.trigger('click');
    expect(wrapper.vm.expandedKPI).toBe('automation-conversions');
    expect(wrapper.find('.expanded-container.show').exists()).toBe(true);
    await automationConversionsArrow.trigger('click');
    expect(wrapper.vm.expandedKPI).toBe(null);
    expect(wrapper.find('.expanded-container.show').exists()).toBe(false);
  });

  it('getDetailComponent returns AutomationConversionsDetail for automation-conversions id', () => {
    expect(wrapper.vm.getDetailComponent('automation-conversions')).toBe(
      'AutomationConversionsDetail'
    );
  });

  it('displays expanded container with AutomationConversionsDetail when expandedKPI is automation-conversions', async () => {
    wrapper.vm.expandedKPI = 'automation-conversions';
    await nextTick();
    const expandedContainer = wrapper.find('.expanded-container.show');
    expect(expandedContainer.exists()).toBe(true);
    const dynamicComponent = expandedContainer.findComponent(
      AutomationConversionsDetail
    );
    expect(dynamicComponent.exists()).toBe(true);
    expect(dynamicComponent.attributes('kpi-id')).toBe(
      'automation-conversions'
    );
  });

  it('displays correct snapshot header', () => {
    expect(wrapper.find('[data-test-snapshot-header]').text()).toBe(
      "Today's Snapshot"
    );
  });

  it('tooltip does not exist in the header', () => {
    const tooltip = wrapper.find('xpl-tooltip');
    expect(tooltip.exists()).toBe(false);
  });
});
