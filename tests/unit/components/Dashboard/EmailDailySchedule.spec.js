import EmailDailySchedule from '@/components/Dashboard/components/EmailDailyScheduleSection/EmailDailySchedule.vue';
import { mount } from '@vue/test-utils';
import authAxios from '@/api/AuthAxios';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

const mockDailyScheduledEmails = [
  {
    id: 1,
    uuid: '1',
    name: 'Lead funnel',
    scheduled_at: {
      date: '2025-04-18 11:30:00.000000',
      timezone_type: 3,
      timezone: 'UTC',
    },
    sent: true,
    scheduled: false,
    draft: false,
    variant: 'success',
  },
  {
    id: 2,
    uuid: '2',
    name: 'Lead funnel',
    scheduled_at: {
      date: '2025-04-18 11:30:00.000000',
      timezone_type: 3,
      timezone: 'UTC',
    },
    sent: false,
    scheduled: false,
    incomplete: true,
    variant: 'inactive',
  },
  {
    id: 3,
    uuid: '3',
    name: 'Lead funnel',
    scheduled_at: {
      date: '2025-04-18 11:30:00.000000',
      timezone_type: 3,
      timezone: 'UTC',
    },
    sent: false,
    scheduled: true,
    incomplete: false,
    variant: 'default',
  },
  {
    id: 4,
    uuid: '4',
    name: 'Lead funnel',
    scheduled_at: {
      date: '2025-04-18 11:30:00.000000',
      timezone_type: 3,
      timezone: 'UTC',
    },
    sent: true,
    scheduled: false,
    incomplete: false,
    variant: 'success',
  },
  {
    id: 5,
    uuid: '5',
    name: 'Lead funnel',
    scheduled_at: {
      date: '2025-04-18 11:30:00.000000',
      timezone_type: 3,
      timezone: 'UTC',
    },
    sent: false,
    scheduled: false,
    incomplete: true,
    variant: 'inactive',
  },
  {
    id: 6,
    uuid: '6',
    name: 'Lead funnel',
    scheduled_at: {
      date: '2025-04-18 11:30:00.000000',
      timezone_type: 3,
      timezone: 'UTC',
    },
    sent: false,
    scheduled: true,
    incomplete: false,
    variant: 'default',
  },
  {
    id: 7,
    uuid: '7',
    name: 'Lead funnel',
    scheduled_at: {
      date: '2025-04-18 11:30:00.000000',
      timezone_type: 3,
      timezone: 'UTC',
    },
    sent: true,
    scheduled: false,
    incomplete: false,
    variant: 'success',
  },
];

describe('EmailDailySchedule.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      '/scheduled-emails/daily-range': {
        daily_scheduled_emails: mockDailyScheduledEmails,
      },
    });
    jest.clearAllMocks();
    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('renders Email Daily Schedule component', () => {
    const wrapper = mount(EmailDailySchedule, {
      ...mocksOpts,
    });
    expect(wrapper.exists()).toBe(true);

    expect(wrapper.find('.xpl-large-card__header-title').exists()).toBe(true);
    expect(wrapper.find('.xpl-large-card__header-title').text()).toBe(
      'Scheduled emails today'
    );
  });

  it('renders Email Daily Schedule component with Email Cards', async () => {
    const wrapper = mount(EmailDailySchedule, {
      ...mocksOpts,
    });
    await flushPromises();
    await nextTick();
    expect(
      wrapper.find('.xpl-large-card__description').text().replace(/\s\s+/g, ' ')
    ).toBe('3 out of 7 sent');

    expect(wrapper.find('[data-testid="email-card"]').exists()).toBe(true);
  });

  it('should redirect to scheduled-emails/:uuid when email card is clicked', async () => {
    const wrapper = mount(EmailDailySchedule, {
      ...mocksOpts,
    });
    await flushPromises();
    await nextTick();
    wrapper.find('[data-testid="email-card-arrow"]').trigger('click');
    expect(wrapper.vm.$router.push).toHaveBeenCalledWith('/scheduled-emails/1');
  });

  it('renders Email Daily Schedule with empty state', async () => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      '/scheduled-emails/daily-range': {
        daily_scheduled_emails: [],
      },
    });

    const wrapper = mount(EmailDailySchedule, {
      ...mocksOpts,
    });
    await flushPromises();
    await nextTick();
    expect(
      wrapper.find('.xpl-large-card__description').text().replace(/\s\s+/g, ' ')
    ).toBe('No scheduled emails today');

    expect(wrapper.find('[data-testid="email-card"]').exists()).toBe(false);
  });
});
