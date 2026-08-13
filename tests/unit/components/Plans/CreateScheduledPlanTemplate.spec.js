import { shallowMount } from '@vue/test-utils';
import CreateScheduledPlanTemplate from '@/components/Plans/CreateScheduledPlanTemplate.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import flushPromises from 'flush-promises';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('Plans/CreateScheduledPlanTemplate.vue', () => {
  let wrapper;
  const mocksOpts = createDefaultMocks();

  const mockGroups = [
    { name: 'Sales', id: 1 },
    { name: 'Marketing', id: 2 },
    { name: 'Events', id: 3 },
  ];

  const mockTemplates = [
    {
      id: 1,
      name: 'Summer Sale Template',
      description: 'Perfect for summer promotions',
      scheduled_plan_template_group_name: 'Sales',
    },
    {
      id: 2,
      name: 'Email Campaign Template',
      description: 'Multi-email marketing campaign',
      scheduled_plan_template_group_name: 'Marketing',
    },
    {
      id: 3,
      name: 'Event Promotion Template',
      description: 'Promote your upcoming events',
      scheduled_plan_template_group_name: 'Events',
    },
  ];

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'plans/templates/groups': { groups: mockGroups },
      'plans/templates': { templates: mockTemplates },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('fetches and displays template groups on load', async () => {
    wrapper = shallowMount(CreateScheduledPlanTemplate, {
      ...mocksOpts,
      stubs: ['TemplatePreview', 'NameScheduledPlanModal', 'ApolloIcon'],
    });

    await flushPromises();

    expect(wrapper.vm.groups).toEqual(mockGroups);
    expect(wrapper.vm.groups).toHaveLength(3);
    expect(wrapper.vm.groups[0].name).toBe('Sales');
    expect(wrapper.vm.group).toBe('Sales');
  });

  it('fetches and displays templates on load', async () => {
    wrapper = shallowMount(CreateScheduledPlanTemplate, {
      ...mocksOpts,
      stubs: ['TemplatePreview', 'NameScheduledPlanModal', 'ApolloIcon'],
    });

    await flushPromises();

    expect(wrapper.vm.templates).toEqual(mockTemplates);
    expect(wrapper.vm.templates).toHaveLength(3);
    expect(wrapper.vm.templates[0].name).toBe('Summer Sale Template');
  });

  it('filters templates based on selected group', async () => {
    wrapper = shallowMount(CreateScheduledPlanTemplate, {
      ...mocksOpts,
      stubs: ['TemplatePreview', 'NameScheduledPlanModal', 'ApolloIcon'],
    });

    await flushPromises();

    wrapper.setData({ group: 'Sales' });

    const filtered = wrapper.vm.filteredTemplates;
    expect(filtered.every((t) => t.scheduled_plan_template_group_name === 'Sales')).toBe(true);

    wrapper.setData({ group: 'Marketing' });

    const marketingFiltered = wrapper.vm.filteredTemplates;
    expect(marketingFiltered.every((t) => t.scheduled_plan_template_group_name === 'Marketing')).toBe(true);
  });

  it('selects a template when selectTemplate is called', async () => {
    wrapper = shallowMount(CreateScheduledPlanTemplate, {
      ...mocksOpts,
      stubs: ['TemplatePreview', 'NameScheduledPlanModal', 'ApolloIcon'],
    });

    await flushPromises();

    const template = mockTemplates[0];
    wrapper.vm.selectTemplate(template);

    expect(wrapper.vm.selectedTemplate).toEqual(template);
  });
});
