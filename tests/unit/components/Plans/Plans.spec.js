import { shallowMount } from '@vue/test-utils';
import { nextTick } from 'vue';
import Plans from '@/components/Plans/Plans.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import flushPromises from 'flush-promises';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('Plans/Plans.vue', () => {
  let wrapper;
  let routeGuardCallback;

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('fetches and displays scheduled plans on load', async () => {
    const mockPlans = [
      {
        id: 1,
        uuid: 'plan-uuid-1',
        name: 'Summer Sale Plan',
        created_at: '2025-01-15T10:00:00Z',
      },
      {
        id: 2,
        uuid: 'plan-uuid-2',
        name: 'Winter Campaign',
        created_at: '2025-02-20T14:30:00Z',
      },
    ];

    setupIntegrationsAuthAxiosGet({
      plans: { scheduled_plans: mockPlans },
    });

    Plans.beforeRouteEnter({}, {}, (cb) => {
      routeGuardCallback = cb;
    });

    await flushPromises();

    const mocksOpts = createDefaultMocks();
    wrapper = shallowMount(Plans, {
      ...mocksOpts,
      stubs: [
        'CreatePlanModal',
        'NameScheduledPlanModal',
        'CreateScheduledPlanTemplate',
        'ApolloIcon',
      ],
    });

    routeGuardCallback(wrapper.vm);
    await flushPromises();

    expect(wrapper.vm.scheduled_plans).toEqual(mockPlans);
    expect(wrapper.vm.scheduled_plans).toHaveLength(2);
    expect(wrapper.vm.scheduled_plans[0].name).toBe('Summer Sale Plan');
    expect(wrapper.vm.scheduled_plans[1].name).toBe('Winter Campaign');
  });

  it('displays empty state when no plans exist', async () => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      plans: { scheduled_plans: [] },
    });

    Plans.beforeRouteEnter({}, {}, (cb) => {
      routeGuardCallback = cb;
    });

    await flushPromises();

    const mocksOpts = createDefaultMocks();
    wrapper = shallowMount(Plans, {
      ...mocksOpts,
      stubs: [
        'CreatePlanModal',
        'NameScheduledPlanModal',
        'CreateScheduledPlanTemplate',
        'ApolloIcon',
      ],
    });

    routeGuardCallback(wrapper.vm);
    await flushPromises();

    expect(wrapper.vm.scheduled_plans).toEqual([]);
    expect(wrapper.find('.first-state').exists()).toBe(true);
  });

  it('filters plans based on search query', async () => {
    const mockPlans = [
      {
        id: 1,
        uuid: 'plan-uuid-1',
        name: 'Summer Sale Plan',
        created_at: '2025-01-15T10:00:00Z',
      },
      {
        id: 2,
        uuid: 'plan-uuid-2',
        name: 'Winter Campaign',
        created_at: '2025-02-20T14:30:00Z',
      },
    ];

    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      plans: { scheduled_plans: mockPlans },
    });

    Plans.beforeRouteEnter({}, {}, (cb) => {
      routeGuardCallback = cb;
    });

    await flushPromises();

    const mocksOpts = createDefaultMocks();
    wrapper = shallowMount(Plans, {
      ...mocksOpts,
      stubs: [
        'CreatePlanModal',
        'NameScheduledPlanModal',
        'CreateScheduledPlanTemplate',
        'ApolloIcon',
      ],
    });

    routeGuardCallback(wrapper.vm);
    await flushPromises();

    wrapper.setData({ query: 'summer' });
    await nextTick();

    expect(wrapper.vm.filteredPlans).toHaveLength(1);
    expect(wrapper.vm.filteredPlans[0].name).toBe('Summer Sale Plan');

    wrapper.setData({ query: 'campaign' });
    await nextTick();

    expect(wrapper.vm.filteredPlans).toHaveLength(1);
    expect(wrapper.vm.filteredPlans[0].name).toBe('Winter Campaign');

    wrapper.setData({ query: '' });
    await nextTick();

    expect(wrapper.vm.filteredPlans).toHaveLength(2);
  });
});
