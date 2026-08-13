import { shallowMount } from '@vue/test-utils';
import CreateCampaignsModal from '@/components/Campaigns/CreateCampaignsModal.vue';
import EventBus from '@/event-bus';
import { createDefaultMocks } from 'tests/test-helpers';

jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

describe('CreateCampaignsModal.vue', () => {
  let wrapper;

  const createWrapper = (activeVendor) => {
    return shallowMount(CreateCampaignsModal, {
      ...createDefaultMocks({
        getters: { currentUserActiveVendor: activeVendor },
      }),
    });
  };

  afterEach(() => {
    wrapper.unmount();
    jest.clearAllMocks();
  });

  it('renders the component', () => {
    wrapper = createWrapper('mindbody');
    expect(wrapper.exists()).toBe(true);
  });

  it('shows the "Browse our Templates" button for supported vendors', () => {
    const supportedVendors = [
      'mindbody',
      'marianatek',
      'membr',
      'field_services_sandbox',
      'fieldedge',
    ];

    supportedVendors.forEach((vendor) => {
      wrapper = createWrapper(vendor);
      expect(wrapper.vm.showCampaignTemplatesButton).toBe(true);
      const templateButton = wrapper.find('.choice');
      expect(templateButton.exists()).toBe(true);
      expect(templateButton.text()).toContain('Browse our Templates');
      wrapper.unmount(); // Clean up after each iteration
    });
  });

  it('calls EventBus.$emit with the correct event when closeModal is called', () => {
    wrapper = createWrapper('mindbody');
    wrapper.vm.closeModal();
    expect(EventBus.$emit).toHaveBeenCalledWith(
      'auto_campaigns.create_modal.close'
    );
  });

  it('calls EventBus.$emit with the correct event and mode when createCampaign is called', () => {
    wrapper = createWrapper('mindbody');
    wrapper.vm.createCampaign('template');
    expect(EventBus.$emit).toHaveBeenCalledWith(
      'auto_campaigns.create_modal.choice',
      'template'
    );
  });
});
