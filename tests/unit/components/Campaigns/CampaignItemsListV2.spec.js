import CampaignItemsListV2 from '@/components/Campaigns/CampaignItemsListV2.vue';
import { mount } from '@vue/test-utils';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';

// Mock the API
jest.mock('@/api', () => ({
  emailPerformance: jest.fn(() =>
    Promise.resolve({
      stats: {
        sent: 100,
        opened_unique: 50,
        clicked_unique: 25,
      },
    })
  ),
}));

// Mock EventBus
jest.mock('@/event-bus', () => ({
  $on: jest.fn(),
  $off: jest.fn(),
}));

describe('CampaignItemsListV2.vue', () => {
  const defaultProps = {
    campaignItem: {
      uuid: 'test-uuid-123',
      name: 'Test Campaign Item',
      type: 'email',
      turned_on_at: '2023-01-01T00:00:00Z',
      paused_at: null,
      scheduled_emails: 150,
    },
  };

  const createWrapper = (props = {}, additionalMocks = {}) => {
    return mount(CampaignItemsListV2, {
      propsData: {
        ...defaultProps,
        ...props,
      },
      ...createDefaultMocks({}, additionalMocks),
      stubs: {
        'xpl-badge': true,
        'xpl-icon': true,
      },
    });
  };

  describe('Component Visibility', () => {
    it('should render the component with email campaign item', () => {
      const wrapper = createWrapper();

      expect(wrapper.exists()).toBe(true);
      expect(wrapper.find('.xpl-list-item').exists()).toBe(true);
      expect(wrapper.find('.title-wrapper h5').text()).toBe(
        'Test Campaign Item'
      );
    });
  });

  describe('Status Display', () => {
    it('should show "Active" status when turned_on_at is set', () => {
      const wrapper = createWrapper();

      expect(wrapper.vm.status).toEqual({
        text: 'Active',
        variant: 'success',
      });
    });

    it('should show "Paused" status when paused_at is set', () => {
      const wrapper = createWrapper({
        campaignItem: {
          ...defaultProps.campaignItem,
          turned_on_at: null,
          paused_at: '2023-01-01T00:00:00Z',
        },
      });

      expect(wrapper.vm.status).toEqual({
        text: 'Paused',
        variant: 'inactive',
      });
    });

    it('should show "Draft" status when neither turned_on_at nor paused_at is set', () => {
      const wrapper = createWrapper({
        campaignItem: {
          ...defaultProps.campaignItem,
          turned_on_at: null,
          paused_at: null,
        },
      });

      expect(wrapper.vm.status).toEqual({
        text: 'Draft',
        variant: 'default',
      });
    });
  });

  describe('Metadata Display', () => {
    it('should show correct metadata for SMS type', () => {
      const wrapper = createWrapper({
        campaignItem: {
          ...defaultProps.campaignItem,
          type: 'sms',
        },
      });

      expect(wrapper.vm.metadata).toEqual({
        text: 'SMS',
        icon: 'comment-discussion',
      });
    });
  });

  describe('Stats Display', () => {
    it('should show stats for active email campaign', async () => {
      const wrapper = createWrapper();
      await nextTick();

      const statsItems = wrapper.vm.statsItems;
      expect(statsItems.length).toBeGreaterThan(0);
      expect(statsItems[0]).toEqual({
        text: 'Scheduled',
        number: '150',
      });
    });

    it('should not show stats for inactive campaign', () => {
      const wrapper = createWrapper({
        campaignItem: {
          ...defaultProps.campaignItem,
          turned_on_at: null,
          paused_at: null,
        },
      });

      const statsItems = wrapper.vm.statsItems;
      expect(statsItems).toEqual([]);
    });
  });

  describe('Click Handling', () => {
    it('should navigate to campaign item when clicked', () => {
      const wrapper = createWrapper();
      const mockRouter = { push: jest.fn() };
      wrapper.vm.$router = mockRouter;

      wrapper.vm.handleClick();

      expect(mockRouter.push).toHaveBeenCalledWith(
        '/campaigns/items/test-uuid-123'
      );
    });
  });

  describe('Email Metrics Fetching', () => {
    it('should fetch email metrics for email campaign items', async () => {
      const wrapper = createWrapper();
      await nextTick();

      expect(wrapper.vm.emailMetrics).toBeTruthy();
    });

    it('should not fetch email metrics for non-email campaign items', async () => {
      const wrapper = createWrapper({
        campaignItem: {
          ...defaultProps.campaignItem,
          type: 'sms',
        },
      });

      await nextTick();
      expect(wrapper.vm.emailMetrics).toBeNull();
    });
  });
});
