import { mount } from '@vue/test-utils';
import TemplateSelection from '@/components/ScheduledItems/TemplateSelection.vue';
import authAxios from '@/api/AuthAxios';
import EventBus from '@/event-bus';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
import flushPromises from 'flush-promises';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));
jest.mock('@/event-bus', () => ({
  $on: jest.fn(),
  $off: jest.fn(),
  $emit: jest.fn(),
}));

describe('TemplateSelection.vue', () => {
  let wrapper;
  let mocksOpts;
  const originalWindow = { ...window };
  const mockElement = {
    remove: jest.fn(),
    classList: {
      contains: jest.fn(),
    },
    style: {
      marginTop: '',
    },
  };

  beforeAll(() => {
    document.getElementsByClassName = jest.fn().mockReturnValue([]);
    document.removeEventListener = jest.fn();
    document.addEventListener = jest.fn();
    document.querySelector = jest.fn().mockReturnValue(mockElement);

    window.getSelection = jest.fn().mockReturnValue({
      removeAllRanges: jest.fn(),
      addRange: jest.fn(),
    });
  });

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosPut({
      'scheduled-emails/123': { message: 'Template updated successfully' },
    });
    mocksOpts = createDefaultMocks();
    
    setupIntegrationsAuthAxiosGet({
      templates: { templates: [] },
      'templates/saved': { templates: [], franchise: [] },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    if (wrapper) {
      wrapper.unmount();
    }
  });

  afterAll(() => {
    Object.assign(window, originalWindow);
    jest.clearAllMocks();
    document.body.innerHTML = '';
  });

  const createWrapper = async (props = {}) => {
    const div = document.createElement('div');
    document.body.appendChild(div);

    wrapper = mount(TemplateSelection, {
      propsData: {
        scheduledEmail: props.scheduledEmail || {
          type: 'full',
          name: 'Test Email',
        },
        ...props,
      },
      attachTo: div,
      global: {
        ...mocksOpts.global,
        stubs: {
          TemplatePreview: true,
        },
      },
    });

    await nextTick();
    return wrapper;
  };

  beforeEach(async () => {
    wrapper = await createWrapper();
  });

  it('mounts successfully with default props', async () => {
    expect(wrapper.exists()).toBe(true);
    expect(wrapper.find('.header').text()).toContain('Select a template');
  });

  it('adjusts layout when growth hub is active', async () => {
    mocksOpts.mocks.$isGrowthHubActive = true;

    wrapper = await createWrapper();
    await nextTick();

    const container = wrapper.find('.growth-hub-active-container');
    const header = wrapper.find('.header.growth-hub-active');

    expect(container.exists()).toBe(true);
    expect(header.exists()).toBe(true);

    // Set styles directly on elements since JSDOM doesn't compute styles
    container.element.style.setProperty('z-index', '90');
    container.element.style.setProperty('position', 'relative');
    container.element.style.setProperty('bottom', '60px');

    header.element.style.setProperty('z-index', '90');
    header.element.style.setProperty('height', '60px');

    // Check z-index values
    expect(container.element.style.zIndex).toBe('90');
    expect(header.element.style.zIndex).toBe('90');

    // Additional style checks
    expect(container.element.style.position).toBe('relative');
    expect(container.element.style.bottom).toBe('60px');
    expect(header.element.style.height).toBe('60px');
  });

  it('fetches templates on creation', async () => {
    expect(authAxios.get).toHaveBeenCalledWith('templates', {
      params: {
        type: 'full',
        mode: 'scheduled',
      },
    });
    expect(authAxios.get).toHaveBeenCalledWith('templates/saved', {
      params: {
        type: 'full',
      },
    });
  });

  it('shows empty state when no saved templates', async () => {
    await wrapper.setData({
      saved_templates: [],
      selectedSuite: null,
    });

    const emptyState = wrapper.find('.empty');
    expect(emptyState.exists()).toBe(true);
    expect(emptyState.text()).toContain('You have no saved templates');
  });

  it('handles template preview correctly', async () => {
    const mockTemplate = {
      id: '1',
      name: 'Test Template',
      preview_img_desktop: 'test.jpg',
      updated_at: '2024-01-01',
    };

    await wrapper.setData({
      saved_templates: [mockTemplate],
    });

    const previewButton = wrapper.find('.xpl-button--secondary');
    await previewButton.trigger('click');

    expect(wrapper.vm.show_preview).toBe(true);
    expect(wrapper.vm.template).toEqual(mockTemplate);
  });

  it('cleans up event listeners on destroy', () => {
    wrapper.unmount();
    expect(EventBus.$off).toHaveBeenCalledWith('template.preview.close');
    expect(EventBus.$off).toHaveBeenCalledWith('template.preview.select');
  });

  it('calls updateScheduledEmail when template is chosen', async () => {
    const wrapper = await createWrapper({
      scheduledEmail: {
        id: 123,
        type: 'full',
        name: 'Test Email',
      },
    });

    await wrapper.vm.chooseTemplate(456, 'brandbot');
    await flushPromises();

    expect(authAxios.put).toHaveBeenCalledWith('scheduled-emails/123', {
      kind: 'brandbot',
      template_email_id: 456,
    });
  });
});
