import { render, screen, waitFor } from '@testing-library/vue';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import CampaignOverviewButtons from '@/components/Campaigns/Campaign/CampaignOverviewButtons.vue';

const PROPS_DATA = {
  uuid: 'test-uuid',
  campaign_prop: { uuid: 'test-uuid' },
  add_contact_popover_text: 'Add a contact',
  add_segment_popover_text: 'Add a segment',
  disable_add_contact: false,
  disable_add_contact_popover: false,
  disable_add_segment: false,
  disable_add_segment_popover: false,
};

describe('CampaignOverview.vue ApolloPopover states', () => {
  let wrapper;
  let mocksOpts;

  beforeEach(async () => {
    jest.clearAllMocks();

    mocksOpts = createDefaultMocks({
      $route: {
        query: {
          name: 'campaign overview',
        },
      },
    });

    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
  });

  afterEach(() => {
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
  });

  const renderComponent = () => {
    wrapper = render(CampaignOverviewButtons, {
      propsData: {
        ...PROPS_DATA,
      },
      ...mocksOpts,
      stubs: ['router-link', 'router-view'],
    });
    return wrapper;
  };

  it('renders Apollo Tooltip around buttons for paused campaigns', async () => {
    // Tooltips are shown when disable_add_contact_popover/disable_add_segment_popover are true
    renderComponent();

    await flushPromises();

    const addContactsButton = await screen.findByText('Add Contacts');
    expect(addContactsButton).toBeInTheDocument();

    const addSegmentButton = await screen.findByText('Add Segment');
    expect(addSegmentButton).toBeInTheDocument();

    await waitFor(() => {
      const addContactsTooltip = addContactsButton.closest(
        '.xpl-tooltip-container'
      );
      expect(addContactsTooltip).toBeTruthy();

      const addSegmentTooltip = addSegmentButton.closest(
        '.xpl-tooltip-container'
      );
      expect(addSegmentTooltip).toBeTruthy();
    });
  });
});
