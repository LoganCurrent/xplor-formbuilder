import AddSegmentGroupCard from '@/components/Dashboard/SegmentGroups/AddSegmentGroupCard.vue';
import { shallowMount } from '@vue/test-utils';
describe('AddSegmentGroupCard.vue', () => {
  let wrapper;

  beforeEach(() => {
    wrapper = shallowMount(AddSegmentGroupCard, {});
  });

  afterEach(() => {
    wrapper.unmount();
  });

  it('renders the card with correct CSS classes', () => {
    expect(wrapper.classes()).toContain('xpl-data-card');
    expect(wrapper.classes()).toContain('add-segment-card');
  });

  it('renders the plus icon', () => {
    const icon = wrapper.find('.segment-card__icon');
    expect(icon.exists()).toBe(true);
    expect(icon.attributes('icon')).toBe('plus');
  });

  it('emits openSegmentGroupSidebar event when clicked', async () => {
    await wrapper.trigger('click');
    expect(wrapper.emitted().openSegmentGroupSidebar).toBeTruthy();
    expect(wrapper.emitted().openSegmentGroupSidebar.length).toBe(1);
  });

  it('has the content wrapper with correct classes', () => {
    const contentDiv = wrapper.find('.add-segment-card__content');
    expect(contentDiv.exists()).toBe(true);
  });
});
