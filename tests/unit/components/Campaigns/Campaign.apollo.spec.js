import { render, screen, waitFor } from '@testing-library/vue';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import Campaign from '@/components/Campaigns/Campaign/Campaign.vue';

jest.mock('@/api/AuthAxios');

jest.mock('tinymce/plugins/autoresize', () => ({}), { virtual: true });
jest.mock('tinymce/plugins/link', () => ({}), { virtual: true });
jest.mock('tinymce/plugins/lists', () => ({}), { virtual: true });
jest.mock('tinymce/plugins/paste', () => ({}), { virtual: true });
jest.mock('tinymce/plugins/textcolor', () => ({}), { virtual: true });
jest.mock('tinymce/plugins/wordcount', () => ({}), { virtual: true });
jest.mock('tinymce/themes/modern', () => ({}), { virtual: true });

jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  getCampaign: jest.fn().mockResolvedValue({
    campaign: {
      id: 88203,
      uuid: 'ca3c68d4-1b59-4515-981f-2b9aa794251a',
      name: 'test campaign',
      is_archived: 1,
      paused_at: null,
      turned_on_at: null,
      enrollment_rule: {
        rule: [],
      },
      goals: [],
    },
  }),
  getCampaignItems: jest.fn().mockResolvedValue({
    campaign_items: [],
  }),
}));

describe('Campaign.vue Apollo tests', () => {
  let mocksOpts;
  let wrapper;

  const renderComponent = () => {
    wrapper = render(Campaign, {
      propsData: {
        show_campaign_stats: false,
        campaign_prop: {
          id: 88203,
          uuid: 'ca3c68d4-1b59-4515-981f-2b9aa794251a',
          name: 'test campaign',
          paused_at: null,
          turned_on_at: null,
          enrollment_rule: {
            rule: [],
          },
          goals: [],
          is_archived: 1,
        },
      },
      ...mocksOpts,
      stubs: ['router-link'],
    });
    return wrapper;
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    mocksOpts = createDefaultMocks();

    // Clean up any existing wrapper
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

  describe('Component initialization', () => {
    it('should render the disabled ApolloButton with tooltip for archived campaign', async () => {
      renderComponent();

      await flushPromises();

      const button = await screen.findByText('Add an auto-action');
      expect(button).toBeInTheDocument();
      expect(button).toBeDisabled();

      await waitFor(() => {
        const tooltipContainer = button.closest('.xpl-tooltip-container');
        expect(tooltipContainer).toBeTruthy();
      });
    });
  });
});
