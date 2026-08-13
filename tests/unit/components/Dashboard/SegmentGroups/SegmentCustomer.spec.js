import SegmentCustomer from '@/components/Dashboard/SegmentGroups/SegmentCustomer.vue';
import { shallowMount } from '@vue/test-utils';
import moment from 'moment';
import { switchMembership } from '@/api';
import { createDefaultMocks } from 'tests/test-helpers';

jest.mock('@/api', () => ({
  switchMembership: jest.fn(),
}));

jest.mock('@/utils/router', () => ({
  buildAccountScopedHrefAfterSwitch: jest.fn(async (path) => path),
}));

const mockRouter = { push: jest.fn() };
const humanDateTimeTz = (date) =>
  moment(date).format('MM/DD/YYYY [at] hh:mm A z');

describe('SegmentCustomer.vue', () => {
  let wrapper;
  const mockData = {
    uuid: '12345',
    fullname: 'John Doe',
    account_name: 'Test Account',
    account_id: 'account-123',
    synced_customers_count: 25,
    created_at: '2023-01-01 09:43:15',
  };

  const mockStore = { dispatch: jest.fn() };
  const mockMessage = Object.assign(jest.fn(), {
    error: jest.fn(),
  });

  beforeEach(() => {
    mockRouter.push.mockReset();
    mockStore.dispatch.mockReset();
    mockMessage.mockReset();
    switchMembership.mockReset();

    wrapper = shallowMount(SegmentCustomer, {
      propsData: { data: mockData },
      ...createDefaultMocks(
        {},
        {
          $router: mockRouter,
          $filters: { humanDateTimeTz: (date) => humanDateTimeTz(date) },
        }
      ),
    });
  });

  it('renders customer fullname correctly', () => {
    const title = wrapper.find('.title');
    expect(title.text()).toBe(mockData.fullname);
  });

  it('renders created_at date correctly', () => {
    const subtitle = wrapper.find('.subtitle');
    expect(subtitle.text()).toBe(
      `Entered on ${humanDateTimeTz(mockData.created_at)}`.trim()
    );
  });

  it('navigates to correct route when customer card is clicked', async () => {
    const icon = wrapper.find('.icon');
    await icon.trigger('click');

    expect(mockRouter.push).toHaveBeenCalledWith(`contacts/${mockData.uuid}`);
  });

  describe('Switch Account Functionality', () => {
    beforeEach(() => {
      wrapper = shallowMount(SegmentCustomer, {
        propsData: {
          data: mockData,
          isHqSyncedSegment: true,
        },
        ...createDefaultMocks(
          {},
          {
            $router: mockRouter,
            $store: mockStore,
            $message: mockMessage,
            $filters: { humanDateTimeTz: (date) => humanDateTimeTz(date) },
          }
        ),
      });
    });

    it('calls switchAccount when HQ synced customer card is clicked', async () => {
      const icon = wrapper.find('.icon');
      await icon.trigger('click');

      expect(mockRouter.push).not.toHaveBeenCalled();
    });

    it('successfully switches account with correct payload', async () => {
      const mockResponse = {
        message: 'Account switched successfully',
        redirect_url: 'https://new-account.example.com/contacts/lists/12345',
      };

      switchMembership.mockResolvedValue(mockResponse);

      delete window.location;
      window.location = { href: '' };

      await wrapper.vm.switchAccount(mockData.account_id, mockData.uuid);

      expect(switchMembership).toHaveBeenCalledWith({
        account_id: 'account-123',
        redirect_url: '/contacts/lists/12345',
      });

      expect(mockStore.dispatch).toHaveBeenCalledWith('refreshUser');

      expect(window.location.href).toBe(
        'https://new-account.example.com/contacts/lists/12345'
      );
    });
  });
});
