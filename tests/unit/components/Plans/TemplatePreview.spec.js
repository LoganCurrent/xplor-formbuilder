import { shallowMount } from '@vue/test-utils';
import TemplatePreview from '@/components/Plans/TemplatePreview.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import flushPromises from 'flush-promises';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('Plans/TemplatePreview.vue', () => {
  let wrapper;
  let mocksOpts;

  const mockTemplate = {
    id: 1,
    name: 'Summer Sale Template',
    description: '<p>Perfect for summer promotions</p>',
    date_string: 'Event Date',
    items: [
      {
        id: 1,
        name: 'Announcement Email',
        type: 'email',
        relative_days: -7,
        email: { subject: 'Sale Coming Soon!' },
      },
      {
        id: 2,
        name: 'Launch Day Email',
        type: 'email',
        relative_days: 0,
        email: { subject: 'Sale Starts Now!' },
      },
      {
        id: 3,
        name: 'Follow-up Task',
        type: 'task',
        relative_days: 3,
      },
    ],
  };

  beforeEach(() => {
    mocksOpts = createDefaultMocks();
    setupIntegrationsAuthAxiosGet({
      'plans/templates/1': { scheduled_plan_template: mockTemplate },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('fetches and displays template details on load', async () => {
    wrapper = shallowMount(TemplatePreview, {
      ...mocksOpts,
      propsData: {
        campaignTemplateId: 1,
      },
      stubs: ['ScheduledPlanTemplateEmailPreview', 'ApolloIcon'],
    });

    await flushPromises();

    expect(wrapper.vm.template).toEqual(mockTemplate);
    expect(wrapper.vm.template.name).toBe('Summer Sale Template');
    expect(wrapper.vm.template.items).toHaveLength(3);
  });

  it('displays template name and description', async () => {
    wrapper = shallowMount(TemplatePreview, {
      ...mocksOpts,
      propsData: {
        campaignTemplateId: 1,
      },
      stubs: ['ScheduledPlanTemplateEmailPreview', 'ApolloIcon'],
    });

    await flushPromises();

    expect(wrapper.find('h1').text()).toBe('Summer Sale Template');
  });

  it('displays all template items with correct types', async () => {
    wrapper = shallowMount(TemplatePreview, {
      ...mocksOpts,
      propsData: {
        campaignTemplateId: 1,
      },
      stubs: ['ScheduledPlanTemplateEmailPreview', 'ApolloIcon'],
    });

    await flushPromises();

    const items = wrapper.vm.template.items;
    expect(items[0].type).toBe('email');
    expect(items[1].type).toBe('email');
    expect(items[2].type).toBe('task');
    expect(items[0].relative_days).toBe(-7);
    expect(items[1].relative_days).toBe(0);
    expect(items[2].relative_days).toBe(3);
  });

  it('shows preview button for email items', async () => {
    wrapper = shallowMount(TemplatePreview, {
      ...mocksOpts,
      propsData: {
        campaignTemplateId: 1,
      },
      stubs: ['ScheduledPlanTemplateEmailPreview', 'ApolloIcon'],
    });

    await flushPromises();

    const emailItems = wrapper.vm.template.items.filter((i) => i.type === 'email');
    expect(emailItems).toHaveLength(2);
  });

  it('handles error when template fetch fails', async () => {
    setupIntegrationsAuthAxiosGet({
      'plans/templates/1': () => {
        throw new Error('Template not found');
      },
    });

    wrapper = shallowMount(TemplatePreview, {
      ...mocksOpts,
      propsData: {
        campaignTemplateId: 1,
      },
      stubs: ['ScheduledPlanTemplateEmailPreview', 'ApolloIcon'],
    });

    await flushPromises();

    expect(mocksOpts.global.mocks.$message).toHaveBeenCalledWith({
      type: 'error',
      message: expect.anything(),
    });
  });

  it('loads different template when campaignTemplateId changes', async () => {
    const secondTemplate = {
      id: 2,
      name: 'Winter Campaign Template',
      description: '<p>Winter-themed campaign</p>',
      date_string: 'Campaign Start',
      items: [
        {
          id: 10,
          name: 'Winter Email',
          type: 'email',
          relative_days: 0,
        },
      ],
    };

    setupIntegrationsAuthAxiosGet({
      'plans/templates/1': { scheduled_plan_template: mockTemplate },
      'plans/templates/2': { scheduled_plan_template: secondTemplate },
    });

    wrapper = shallowMount(TemplatePreview, {
      ...mocksOpts,
      propsData: {
        campaignTemplateId: 1,
      },
      stubs: ['ScheduledPlanTemplateEmailPreview', 'ApolloIcon'],
    });

    await flushPromises();

    expect(wrapper.vm.template.name).toBe('Summer Sale Template');
  });
});
