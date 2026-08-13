import { shallowMount } from '@vue/test-utils';
import SegmentUsageDisplay from '@/components/Contacts/ContactLists/SegmentUsageDisplay.vue';

describe('SegmentUsageDisplay.vue', () => {
  let wrapper;

  const segmentsWithUsage = [
    {
      id: 1,
      name: 'Test Segment',
      has_usage: true,
      usage: {
        campaigns: [
          { id: 1, campaign_name: 'Test Campaign', usage_type: 'entry' },
        ],
        scheduled_emails: [{ id: 1, name: 'Test Email' }],
        segment_rules: [{ id: 1, name: 'Test Smart Segment' }],
      },
    },
  ];

  const segmentsWithoutUsage = [
    {
      id: 1,
      name: 'Test Segment',
      has_usage: false,
      usage: { campaigns: [], scheduled_emails: [], segment_rules: [] },
    },
  ];

  beforeEach(() => {
    wrapper = shallowMount(SegmentUsageDisplay, {
      propsData: {
        segmentsUsage: [],
        isLoading: false,
      },
    });
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
    }
  });

  it('shows loading spinner when isLoading is true', async () => {
    await wrapper.setProps({ isLoading: true });
    expect(wrapper.find('.usage-loading').exists()).toBe(true);
    expect(wrapper.find('.loading-spinner').exists()).toBe(true);
  });

  it('shows usage display when segments have usage', async () => {
    await wrapper.setProps({ segmentsUsage: segmentsWithUsage });
    expect(wrapper.find('.usage-display').exists()).toBe(true);
    expect(wrapper.find('.usage-title').text()).toBe(
      'Cannot delete segments with usage'
    );
  });

  it('hides usage display when segments have no usage', async () => {
    await wrapper.setProps({ segmentsUsage: segmentsWithoutUsage });
    expect(wrapper.find('.usage-display').exists()).toBe(false);
  });

  it('displays segment name and usage details', async () => {
    await wrapper.setProps({ segmentsUsage: segmentsWithUsage });

    expect(wrapper.find('.segment-name').text()).toBe('Segment: Test Segment');
    expect(wrapper.text()).toContain('Campaigns (1):');
    expect(wrapper.text()).toContain('Scheduled Emails (1):');
    expect(wrapper.text()).toContain('Smart Segments (1):');
  });
});
