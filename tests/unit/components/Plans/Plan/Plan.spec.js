import { shallowMount } from '@vue/test-utils';
import Plan from '@/components/Plans/Plan/Plan.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import flushPromises from 'flush-promises';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPut,
  setupIntegrationsAuthAxiosDelete,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('Plans/Plan/Plan.vue', () => {
  let wrapper;
  let routeGuardCallback;
  let mocksOpts;

  const mockPlanResponse = {
    scheduled_plan: {
      id: 1,
      uuid: 'plan-uuid-1',
      name: 'Test Plan',
      created_at: '2025-01-15T10:00:00Z',
    },
    scheduled_plan_items: {
      '2025-01-20': [
        {
          id: 10,
          uuid: 'item-uuid-1',
          name: 'Marketing Email',
          type: 'scheduled_email',
          scheduled: true,
          sent: false,
          scheduled_at: '2025-01-20T09:00:00Z',
          email_id: 100,
        },
      ],
      '2025-01-22': [
        {
          id: 11,
          uuid: 'item-uuid-2',
          name: 'Follow-up Task',
          type: 'scheduled_task',
          complete: false,
          associated_contact_email: 'test@example.com',
        },
      ],
    },
  };

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
    setupIntegrationsAuthAxiosGet({
      'plans/plan-uuid-1': mockPlanResponse,
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('fetches and displays plan details on load', async () => {
    Plan.beforeRouteEnter(
      { params: { uuid: 'plan-uuid-1' } },
      {},
      (cb) => {
        routeGuardCallback = cb;
      }
    );

    await flushPromises();

    wrapper = shallowMount(Plan, {
      ...mocksOpts,
      propsData: {
        uuid: 'plan-uuid-1',
      },
      stubs: [
        'TasksSidebar',
        'PhoneCallsSidebar',
        'ScheduledEmail',
        'BBAvatar',
        'ScheduledEmailMetrics',
        'DropdownButton',
        'ApolloIcon',
      ],
    });

    routeGuardCallback(wrapper.vm);
    await flushPromises();

    expect(wrapper.vm.scheduled_plan).toEqual(mockPlanResponse.scheduled_plan);
    expect(wrapper.vm.scheduled_plan_items).toEqual(mockPlanResponse.scheduled_plan_items);
    expect(wrapper.vm.scheduled_plan.name).toBe('Test Plan');
    expect(Object.keys(wrapper.vm.scheduled_plan_items)).toHaveLength(2);
  });

  it('updates plan name when editName is called', async () => {
    setupIntegrationsAuthAxiosPut({
      'plans/1': { message: 'Plan updated successfully' },
    });

    Plan.beforeRouteEnter(
      { params: { uuid: 'plan-uuid-1' } },
      {},
      (cb) => {
        routeGuardCallback = cb;
      }
    );

    await flushPromises();

    wrapper = shallowMount(Plan, {
      ...mocksOpts,
      propsData: {
        uuid: 'plan-uuid-1',
      },
      stubs: [
        'TasksSidebar',
        'PhoneCallsSidebar',
        'ScheduledEmail',
        'BBAvatar',
        'ScheduledEmailMetrics',
        'DropdownButton',
        'ApolloIcon',
      ],
    });

    routeGuardCallback(wrapper.vm);
    await flushPromises();

    wrapper.vm.scheduled_plan.name = 'Updated Plan Name';
    await wrapper.vm.editName();
    await flushPromises();

    expect(mocksOpts.global.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Plan updated successfully',
    });
  });

  it('deletes plan when deletePlan is confirmed', async () => {
    setupIntegrationsAuthAxiosDelete({
      'plans/1': { message: 'Plan deleted successfully' },
    });

    mocksOpts.global.mocks.$confirm.mockResolvedValue(true);

    Plan.beforeRouteEnter(
      { params: { uuid: 'plan-uuid-1' } },
      {},
      (cb) => {
        routeGuardCallback = cb;
      }
    );

    await flushPromises();

    wrapper = shallowMount(Plan, {
      ...mocksOpts,
      propsData: {
        uuid: 'plan-uuid-1',
      },
      stubs: [
        'TasksSidebar',
        'PhoneCallsSidebar',
        'ScheduledEmail',
        'BBAvatar',
        'ScheduledEmailMetrics',
        'DropdownButton',
        'ApolloIcon',
      ],
    });

    routeGuardCallback(wrapper.vm);
    await flushPromises();

    await wrapper.vm.deletePlan();
    await flushPromises();

    expect(mocksOpts.global.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Plan deleted successfully',
    });
    expect(mocksOpts.global.mocks.$router.push).toHaveBeenCalledWith('/plans');
  });

  it('refetches plan when fetchScheduledPlan is called', async () => {
    const updatedResponse = {
      ...mockPlanResponse,
      scheduled_plan: {
        ...mockPlanResponse.scheduled_plan,
        name: 'Refreshed Plan Name',
      },
    };

    Plan.beforeRouteEnter(
      { params: { uuid: 'plan-uuid-1' } },
      {},
      (cb) => {
        routeGuardCallback = cb;
      }
    );

    await flushPromises();

    wrapper = shallowMount(Plan, {
      ...mocksOpts,
      propsData: {
        uuid: 'plan-uuid-1',
      },
      stubs: [
        'TasksSidebar',
        'PhoneCallsSidebar',
        'ScheduledEmail',
        'BBAvatar',
        'ScheduledEmailMetrics',
        'DropdownButton',
        'ApolloIcon',
      ],
    });

    routeGuardCallback(wrapper.vm);
    await flushPromises();

    setupIntegrationsAuthAxiosGet({
      'plans/plan-uuid-1': updatedResponse,
    });

    await wrapper.vm.fetchScheduledPlan();
    await flushPromises();

    expect(wrapper.vm.scheduled_plan.name).toBe('Refreshed Plan Name');
  });

  it('displays empty state when plan has no items', async () => {
    const emptyResponse = {
      scheduled_plan: mockPlanResponse.scheduled_plan,
      scheduled_plan_items: {},
    };

    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'plans/plan-uuid-1': emptyResponse,
    });

    Plan.beforeRouteEnter(
      { params: { uuid: 'plan-uuid-1' } },
      {},
      (cb) => {
        routeGuardCallback = cb;
      }
    );

    await flushPromises();

    wrapper = shallowMount(Plan, {
      ...mocksOpts,
      propsData: {
        uuid: 'plan-uuid-1',
      },
      stubs: [
        'TasksSidebar',
        'PhoneCallsSidebar',
        'ScheduledEmail',
        'BBAvatar',
        'ScheduledEmailMetrics',
        'DropdownButton',
        'ApolloIcon',
      ],
    });

    routeGuardCallback(wrapper.vm);
    await flushPromises();

    expect(Object.keys(wrapper.vm.scheduled_plan_items)).toHaveLength(0);
    expect(wrapper.find('.plan-inner .empty').exists()).toBe(true);
  });
});
