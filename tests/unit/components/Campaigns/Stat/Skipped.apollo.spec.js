import { render, screen, waitFor } from '@testing-library/vue';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import Skipped from '@/components/Campaigns/Campaign/Stats/Skipped';
import authAxios from '@/api/AuthAxios';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

const SKIPPED_CONTACTS_RESPONSE = {
  contacts: {
    current_page: 1,
    data: [
      {
        id: 664972479,
        uuid: '774176a1-9c31-4856-84a6-0648460d5e6a',
        email: 'lisaceciliapark@gmail.com',
        first_name: 'Lisa',
        last_name: 'Park',
        unsubscribed_at: null,
        unsubscribed_sms_at: '2023-04-07 20:32:01',
        enrolled_at: '2021-10-14 20:55:57',
      },
      {
        id: 664972670,
        uuid: 'c6993e95-01df-407a-be15-50bc95b84aaa',
        email: 'ilona-barran@shaw.ca',
        first_name: 'Ilona',
        last_name: 'Barran',
        unsubscribed_at: '2021-08-29 15:59:24',
        unsubscribed_sms_at: '2021-07-29 17:03:48',
        enrolled_at: '2022-12-18 09:06:06',
      },
    ],
    from: 1,
    last_page: 1,
    next_page_url: null,
    per_page: 20,
    prev_page_url: null,
    to: 2,
    total: 2,
  },
};

describe('Campaign.vue Apollo tests', () => {
  let wrapper;
  let mocksOpts;

  const renderComponent = () => {
    wrapper = render(Skipped, {
      propsData: {
        loading: false,
        show_contact_activity: false,
        selectedContact: null,
        query: '',
        contacts: null,
        select_all: false,
        campaign: {
          id: 88234,
          uuid: 'bb6bafe7-f37d-40fc-9c06-fcafc08efd3a',
          name: 'ev skipped test 2',
          account_id: 3495,
          no_entry_rule: 0,
          no_goals: 0,
          no_exit_rule: 1,
          metadata: {
            contacts_expire: false,
            contacts_expire_days: null,
          },
          paused_at: null,
          turned_on_at: '2023-05-24 20:56:10',
          created_at: '2023-05-24 20:12:06',
          updated_at: '2023-05-24 20:56:10',
          deleted_at: null,
          description: null,
          is_archived: 0,
          rule_id: 1156740,
          enrollment_rule: {
            rule: [],
            id: 1156740,
            count: 100,
            enrolled: 32,
          },
          goals: [],
          total_goal: 6,
          skipped: 8,
          sync_type: null,
        },
      },
      ...mocksOpts,
      stubs: ['router-link'],
    });
    return wrapper;
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'campaigns/*/skipped-contacts': SKIPPED_CONTACTS_RESPONSE,
    });

    mocksOpts = createDefaultMocks();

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
    resetIntegrationsAuthAxiosMocks();
  });

  describe('Component initialization', () => {
    it('loads skipped contacts via authAxios on mount and renders contact data', async () => {
      renderComponent();

      await flushPromises();

      expect(authAxios.get).toHaveBeenCalledWith(
        'campaigns/88234/skipped-contacts',
        {
          params: {
            page: 0,
            query: '',
            limit: expect.any(Number),
          },
        }
      );
      expect(await screen.findByText('Lisa Park')).toBeInTheDocument();
      expect(await screen.findByText('lisaceciliapark@gmail.com')).toBeInTheDocument();
      expect(await screen.findByText('ilona-barran@shaw.ca')).toBeInTheDocument();
    });

    it('should render the ApolloTooltip', async () => {
      renderComponent();

      await flushPromises();

      const icon = await screen.findByTitle('Info');
      expect(icon).toBeInTheDocument();

      await waitFor(() => {
        const tooltipContainer = icon.closest('.xpl-tooltip-container');
        expect(tooltipContainer).toBeTruthy();
      });
    });
  });
});
