import { shallowMount } from '@vue/test-utils';
import NameScheduledPlanModal from '@/components/Plans/NameScheduledPlanModal.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import flushPromises from 'flush-promises';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('Plans/NameScheduledPlanModal.vue', () => {
  let wrapper;
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
    setupIntegrationsAuthAxiosPost({
      plans: (_url, _config, body) => ({
        message: 'Plan created successfully',
        scheduled_plan: {
          id: 123,
          uuid: 'new-plan-uuid',
          name: body.name,
          created_at: '2025-01-21T10:00:00Z',
        },
      }),
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('creates a plan when form is submitted with valid name', async () => {
    wrapper = shallowMount(NameScheduledPlanModal, {
      ...mocksOpts,
      stubs: ['ApolloIcon'],
    });

    wrapper.setData({ name: 'New Marketing Plan' });

    await wrapper.vm.createPlan();
    await flushPromises();

    expect(mocksOpts.global.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Plan created successfully',
    });
    expect(mocksOpts.global.mocks.$router.push).toHaveBeenCalledWith('/plans/new-plan-uuid');
  });

  it('creates a plan with template data when provided', async () => {
    const mockTemplate = {
      id: 5,
      name: 'Template Plan',
      date_string: 'Event Date',
    };

    wrapper = shallowMount(NameScheduledPlanModal, {
      ...mocksOpts,
      propsData: {
        template: mockTemplate,
      },
      stubs: ['ApolloIcon'],
    });

    wrapper.setData({
      name: 'Summer Event',
      date: '2025-07-15',
    });

    await wrapper.vm.createPlan();
    await flushPromises();

    expect(mocksOpts.global.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Plan created successfully',
    });
    expect(mocksOpts.global.mocks.$router.push).toHaveBeenCalledWith('/plans/new-plan-uuid');
  });

  it('does not create plan when name is too short', async () => {
    wrapper = shallowMount(NameScheduledPlanModal, {
      ...mocksOpts,
      stubs: ['ApolloIcon'],
    });

    wrapper.setData({ name: 'abc' });

    await wrapper.vm.createPlan();
    await flushPromises();

    expect(mocksOpts.global.mocks.$message).not.toHaveBeenCalled();
    expect(mocksOpts.global.mocks.$router.push).not.toHaveBeenCalled();
  });

  it('displays error message when plan creation fails', async () => {
    setupIntegrationsAuthAxiosPost({
      plans: () => {
        throw new Error('Creation failed');
      },
    });

    wrapper = shallowMount(NameScheduledPlanModal, {
      ...mocksOpts,
      stubs: ['ApolloIcon'],
    });

    wrapper.setData({ name: 'Test Plan' });

    await wrapper.vm.createPlan();
    await flushPromises();

    expect(mocksOpts.global.mocks.$message).toHaveBeenCalledWith({
      type: 'error',
      message: expect.anything(),
    });
  });
});
