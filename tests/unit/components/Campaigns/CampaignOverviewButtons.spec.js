import CampaignOverviewButtons from '@/components/Campaigns/Campaign/CampaignOverviewButtons.vue';
import EventBus from '@/event-bus';
import { shallowMount } from '@vue/test-utils';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';

describe('CampaignOverviewButtons.vue', () => {
  let wrapper;

  const propsData = {
    uuid: 'test-uuid',
    campaign_prop: { uuid: 'test-uuid' },
    add_contact_popover_text: 'Add a contact',
    add_segment_popover_text: 'Add a segment',
    disable_add_contact: false,
    disable_add_contact_popover: false,
    disable_add_segment: false,
    disable_add_segment_popover: false,
  };

  beforeEach(() => {
    wrapper = shallowMount(CampaignOverviewButtons, {
      propsData,
      ...createDefaultMocks(),
    });
  });

  afterEach(() => {
    wrapper.unmount();
  });

  it('renders properly', () => {
    expect(wrapper.exists()).toBe(true);
    expect(wrapper.find('.contact-header').text()).toBe(
      'Manually add contacts or a segment'
    );
  });

  it('sets campaign data correctly from props', () => {
    expect(wrapper.vm.campaign).toEqual(propsData.campaign_prop);
  });

  it('closes modals when event is emitted', async () => {
    wrapper.vm.show_add_contact_modal = true;
    wrapper.vm.show_add_segment_modal = true;

    EventBus.$emit('add_contact_modal.close');
    await nextTick();
    expect(wrapper.vm.show_add_contact_modal).toBe(false);

    EventBus.$emit('add_segment_modal.close');
    await nextTick();
    expect(wrapper.vm.show_add_segment_modal).toBe(false);
  });

  it('shows the AddContactModal when show_add_contact_modal is true', async () => {
    wrapper.setData({ show_add_contact_modal: true });
    await nextTick();
    expect(wrapper.findComponent({ name: 'AddContactModal' }).exists()).toBe(
      true
    );
  });

  it('shows the AddSegmentModal when show_add_segment_modal is true', async () => {
    wrapper.setData({ show_add_segment_modal: true });
    await nextTick();

    expect(wrapper.findComponent({ name: 'AddSegmentModal' }).exists()).toBe(
      true
    );
  });

  it('does not show the AddContactModal when show_add_contact_modal is false', async () => {
    wrapper.setData({ show_add_contact_modal: false });
    await nextTick();

    expect(wrapper.findComponent({ name: 'AddContactModal' }).exists()).toBe(
      false
    );
  });

  it('does not show the AddSegmentModal when show_add_segment_modal is false', async () => {
    wrapper.setData({ show_add_segment_modal: false });
    await nextTick();

    expect(wrapper.findComponent({ name: 'AddSegmentModal' }).exists()).toBe(
      false
    );
  });
});
