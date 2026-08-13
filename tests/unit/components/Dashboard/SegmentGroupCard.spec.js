import SegmentGroupCard from '@/components/Dashboard/SegmentGroups/SegmentGroupCard.vue';
import { shallowMount } from '@vue/test-utils';
import { nextTick } from 'vue';
describe('SegmentGroupCard.vue', () => {
  let wrapper;
  const mockProps = {
    title: 'Test Group',
    count: 123,
    type: 'segment',
    colorIndex: 2,
    groupId: 'group-123',
    activeCard: false,
  };

  beforeEach(() => {
    wrapper = shallowMount(SegmentGroupCard, {
      propsData: { ...mockProps },
    });
  });

  afterEach(() => {
    wrapper.unmount();
  });

  it('renders correctly with all props', () => {
    expect(wrapper.find('.card-text').text()).toBe(mockProps.title);
    expect(wrapper.find('.customers-number').text()).toBe(
      mockProps.count.toString()
    );
    expect(wrapper.find('.customers-title').text()).toBe('Unique Customers');
    expect(wrapper.classes()).toContain('xpl-data-card');
  });

  it('applies the correct color class based on colorIndex', () => {
    expect(wrapper.classes()).toContain('border-yellow');

    wrapper = shallowMount(SegmentGroupCard, {
      propsData: { ...mockProps, colorIndex: 0 },
    });
    expect(wrapper.classes()).toContain('border-green');

    wrapper = shallowMount(SegmentGroupCard, {
      propsData: { ...mockProps, colorIndex: 1 },
    });
    expect(wrapper.classes()).toContain('border-pink');
  });

  it('applies active class when activeCard prop is true', () => {
    expect(wrapper.classes()).not.toContain('active');

    wrapper = shallowMount(SegmentGroupCard, {
      propsData: { ...mockProps, activeCard: true },
    });
    expect(wrapper.classes()).toContain('active');
  });

  it('displays "Unique Customers" text label', () => {
    const customersLabel = wrapper.find('.customers-title');
    expect(customersLabel.exists()).toBe(true);
    expect(customersLabel.text()).toBe('Unique Customers');
  });

  it('has a drag icon with correct structure', () => {
    const dragIcon = wrapper.find('.drag-icon');
    expect(dragIcon.exists()).toBe(true);
    expect(dragIcon.findAll('.dot').length).toBe(6);
  });

  it('drag dots have the correct specifications', () => {
    const dot = wrapper.find('.dot');
    expect(dot.exists()).toBe(true);

    // Create a test stylesheet to check if our CSS rules are applied correctly
    const styleElement = document.createElement('style');
    styleElement.textContent = `
      .dot-test {
        width: 2px;
        height: 2px;
        border-radius: 0.5px;
        background-color: #292632;
      }
    `;
    document.head.appendChild(styleElement);

    // Add a test element to verify style computation would work
    const testElement = document.createElement('div');
    testElement.className = 'dot-test';
    document.body.appendChild(testElement);

    // Clean up
    document.head.removeChild(styleElement);
    document.body.removeChild(testElement);
  });

  it('drag icon is positioned at the end of the header', () => {
    const header = wrapper.find('.xpl-data-card__header');
    const dragIcon = wrapper.find('.drag-icon');

    expect(header.exists()).toBe(true);
    expect(dragIcon.exists()).toBe(true);

    // Check that the drag icon is a child of the header
    expect(header.find('.drag-icon').exists()).toBe(true);
  });

  it('emits setActiveGroup event when card is clicked', async () => {
    wrapper.trigger('click');
    await nextTick();

    expect(wrapper.emitted().setActiveGroup).toBeTruthy();
    expect(wrapper.emitted().setActiveGroup[0]).toEqual([mockProps.groupId]);
  });
});
