import { mount } from '@vue/test-utils';
import CreateAutomationSegment from '@/components/Campaigns/Campaign/CreateAutomationSegment';
import { createDefaultMocks, getWrapperProps } from 'tests/test-helpers';
describe('CreateAutomationSegment.vue', () => {
  let wrapper;

  const renderComponent = (props = {}) => {
    wrapper = mount(CreateAutomationSegment, {
      ...createDefaultMocks(),
      stubs: ['router-view'],
      propsData: {
        openSidebar: jest.fn(),
        disabled: false,
        disabledReason: null,
        contact_list: [],
        ...props,
      },
    });
  };

  it('Renders correct content', async () => {
    renderComponent();

    expect(wrapper.find('.title').text()).toBe(
      'Create Custom Automation Segment'
    );
    expect(wrapper.find('.description').text().replace(/\s\s+/g, ' ')).toBe(
      'Combine any of our 20+ conditions to create the perfect custom segment for this automation.'
    );
    expect(wrapper.find('xpl-button').text()).toContain('Create');
  });

  it('Renders disabled Create button when disabled prop is forwarded ', async () => {
    renderComponent({ disabled: true, disabledReason: 'Test Popup' });

    const button = wrapper.find('xpl-button');
    expect(button.attributes()).toHaveProperty('disabled');
    expect(getWrapperProps(button).disabled).toBe(true);
    button.trigger('mouseenter');

    const popup = wrapper.find("[data-testid='automation-segment-popup']");
    expect(popup.exists()).toBe(true);
  });

  it('Renders Create button and executes correct CTA', async () => {
    const cta = jest.fn();
    renderComponent({ openSidebar: cta });

    const button = wrapper.find('xpl-button');
    expect(button.attributes()).not.toHaveProperty('disabled');
    expect(getWrapperProps(button).disabled).toBe(undefined);
    button.trigger('click');
    expect(cta).toHaveBeenCalled();
  });
});
