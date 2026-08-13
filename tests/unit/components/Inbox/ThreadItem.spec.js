import fs from 'fs';
import path from 'path';
import { mount } from '@vue/test-utils';
import ThreadItem from '@/components/Inbox/ThreadItem.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';
import moment from 'moment';
import { createDefaultMocks } from 'tests/test-helpers';

const threadItemSourcePath = path.resolve(
  __dirname,
  '../../../../src/components/Inbox/ThreadItem.vue'
);
const threadItemSource = fs.readFileSync(threadItemSourcePath, 'utf8');

describe('ThreadItem.vue', () => {
  const thread = {
    contact_id: '123',
    email: 'test@example.com',
    first_name: 'John',
    last_name: 'Doe',
    created_at: moment().toISOString(),
    body: 'This is a test message',
    unread: true,
    isNewMessage: false,
  };

  const selectedThread = { contact_id: '123' };
  let wrapper;

  beforeEach(() => {
    wrapper = mount(ThreadItem, {
      propsData: { thread, selectedThread },
      ...createDefaultMocks(),
    });
  });

  it('renders correctly with required props', () => {
    expect(wrapper.find('.contact').text()).toBe('John Doe');
    expect(wrapper.find('.body').text()).toBe('This is a test message');
  });
  it('displays email if first_name is missing', async () => {
    await wrapper.setProps({
      thread: { ...thread, first_name: '', last_name: '' },
    });
    expect(wrapper.find('.contact').text()).toBe('test@example.com');
  });
  it('displays phone number instead of inbound SMS email if first_name is missing', async () => {
    await wrapper.setProps({
      thread: {
        ...thread,
        first_name: null,
        last_name: null,
        from: '+17724734678',
        email: '+17724734678@inbound-sms',
      },
    });
    expect(wrapper.find('.contact').text()).toBe('+17724734678');
  });
  it('prefers match_phone over from/to for inbound SMS threads', async () => {
    await wrapper.setProps({
      thread: {
        ...thread,
        first_name: null,
        last_name: null,
        from: '+15551234567',
        to: '+15559876543',
        match_phone: '+17724734678',
        brandbot_phone: '+17724734678',
        email: '+17724734678@inbound-sms',
      },
    });
    expect(wrapper.find('.contact').text()).toBe('+17724734678');
  });
  it('prefers brandbot_phone over from/to when match_phone is absent', async () => {
    await wrapper.setProps({
      thread: {
        ...thread,
        first_name: null,
        last_name: null,
        from: '+15551234567',
        brandbot_phone: '+17724734678',
        email: '+17724734678@inbound-sms',
      },
    });
    expect(wrapper.find('.contact').text()).toBe('+17724734678');
  });
  it('displays matched contact count when multiple contacts match the thread number', async () => {
    await wrapper.setProps({
      thread: {
        ...thread,
        matched_contact_count: 3,
      },
    });

    expect(wrapper.find('.matched-contact-count').text()).toBe('3 matches');
  });
  it('displays unread icon if thread is unread', () => {
    expect(wrapper.find('.unread .unread-bullet').exists()).toBe(true);
  });
  it('does not render if thread is a new message', async () => {
    await wrapper.setProps({ thread: { ...thread, isNewMessage: true } });
    expect(wrapper.find('.thread').exists()).toBe(false);
  });
  it('emits select-thread event when clicked', async () => {
    await wrapper.trigger('click');
    expect(wrapper.emitted('select-thread')).toBeTruthy();
    expect(wrapper.emitted('select-thread')[0]).toEqual([thread]);
  });
  it('applies active class when selected', () => {
    expect(wrapper.classes()).toContain('active');
  });
  it('formats date correctly using threadDate function', async () => {
    const dateText = wrapper.find('.text-muted').text();
    expect(dateText).toMatch(/^(\d{1,2}:\d{2} [AP]M|\d{2}\/\d{2}\/\d{2})$/);
  });
  it('returns empty string for null date', () => {
    const result = wrapper.vm.threadDate(null);
    expect(result).toBe('');
  });
  it("returns time in h:mm A format for today's date", () => {
    const today = moment().utc();
    const result = wrapper.vm.threadDate(today);
    expect(result).toMatch(/^\d{1,2}:\d{2} [AP]M$/);
  });
  it('returns date in DD/MM/YY format for other dates', () => {
    const yesterday = moment().subtract(1, 'days').utc();
    const result = wrapper.vm.threadDate(yesterday);
    expect(result).toMatch(/^\d{2}\/\d{2}\/\d{2}$/);
  });
  it('handles timezone conversion correctly', () => {
    const specificDate = moment.utc('2024-03-15T15:30:00Z');
    const result = wrapper.vm.threadDate(specificDate);
    expect(result).toBeTruthy();
  });
  it('displays warning icon and failed_at title when thread.failed_at is present', async () => {
    const failedAtDate = moment().subtract(1, 'hour').toISOString();
    const mockHumanDateTime = jest.fn(() => 'Formatted Failed Date');
    await wrapper.setProps({
      thread: { ...thread, failed_at: failedAtDate },
    });
    const wrapperWithFailure = mount(ThreadItem, {
      propsData: {
        thread: { ...thread, failed_at: failedAtDate },
        selectedThread,
      },
      ...createDefaultMocks(
        { getters: { currentTimezone: 'UTC' } },
        {
          $filters: {
            humanDateMin: jest.fn(() => 'Feb 5th'),
            humanDateTime: mockHumanDateTime,
          },
        }
      ),
    });

    const warningIcon = wrapperWithFailure
      .find('.unread')
      .findComponent(ApolloIcon);
    expect(warningIcon.exists()).toBe(true);
    expect(warningIcon.props('icon')).toBe('triangle-warning');
    expect(warningIcon.element.parentElement.getAttribute('title')).toBe(
      `Failed at Formatted Failed Date`
    );
    expect(mockHumanDateTime).toHaveBeenCalledWith(failedAtDate);
    expect(wrapperWithFailure.find('.text-muted').text()).toMatch(
      /^(\d{1,2}:\d{2} [AP]M|\d{2}\/\d{2}\/\d{2})$/
    );
  });

  it('displays both unread bullet and failed warning when thread is unread and failed', async () => {
    const failedAtDate = moment().subtract(1, 'hour').toISOString();
    const combinedWrapper = mount(ThreadItem, {
      propsData: {
        thread: { ...thread, unread: true, failed_at: failedAtDate },
        selectedThread: null,
      },
      ...createDefaultMocks(
        { getters: { currentTimezone: 'UTC' } },
        {
          $filters: {
            humanDateMin: jest.fn(() => 'Feb 5th'),
            humanDateTime: jest.fn(() => 'Formatted Failed Date'),
          },
        }
      ),
    });

    const indicatorColumn = combinedWrapper.find('.unread');
    expect(indicatorColumn.find('.unread-bullet').exists()).toBe(true);

    const warningIcon = indicatorColumn.findComponent(ApolloIcon);
    expect(warningIcon.exists()).toBe(true);
    expect(warningIcon.props('icon')).toBe('triangle-warning');

    const threadItemSource = fs.readFileSync(
      path.join(__dirname, '../../../../src/components/Inbox/ThreadItem.vue'),
      'utf8'
    );
    expect(threadItemSource).not.toMatch(/\.unread\s*\{[^}]*width:\s*10px/s);
  });

  it('renders unknown contact label when feature flag is enabled', async () => {
    const mocks = createDefaultMocks();
    mocks.mocks.$store.getters.featureFlags.inboxUnknownContactThreadsEnabled = true;

    const unknownThread = {
      contact_id: '+15551640504',
      from: '+15551640504',
      first_name: 'Unknown',
      last_name: '+1 (555) 164-0504',
      is_unknown_contact: true,
      body: 'Hello?',
      created_at: moment().toISOString(),
      unread: true,
    };

    const unknownWrapper = mount(ThreadItem, {
      propsData: {
        thread: unknownThread,
        selectedThread: null,
      },
      ...mocks,
    });

    expect(unknownWrapper.find('.contact').text()).toBe(
      'Unknown: +1 (555) 164-0504'
    );
  });

  describe('long contact email header layout (BTQ1-297)', () => {
    const longEmail =
      'very.long.contact.email.address.that.exceeds.thread.column.width@example.com';

    it('renders full long email as contact label and keeps date in header row', async () => {
      const pastDate = moment().subtract(2, 'days').utc().toISOString();
      const longEmailWrapper = mount(ThreadItem, {
        propsData: {
          thread: {
            ...thread,
            first_name: '',
            last_name: '',
            email: longEmail,
            created_at: pastDate,
          },
          selectedThread: null,
        },
        ...createDefaultMocks(),
      });

      const header = longEmailWrapper.find('.header');
      expect(header.find('.contact').text()).toBe(longEmail);
      expect(header.find('.text-muted').text()).toMatch(/^\d{2}\/\d{2}\/\d{2}$/);
    });

    it('truncates long contact emails in header CSS (JSDOM does not apply SFC styles)', () => {
      expect(threadItemSource).toMatch(
        /\.threads\s+\.thread\s+\.contact\s*\{[^}]*flex:\s*1[^}]*min-width:\s*0[^}]*overflow:\s*hidden[^}]*text-overflow:\s*ellipsis[^}]*white-space:\s*nowrap/s
      );
    });

    it('prevents header date from shrinking in CSS (JSDOM does not apply SFC styles)', () => {
      expect(threadItemSource).toMatch(
        /\.threads\s+\.thread\s+\.thread-inner\s*>\s*\.header\s*>\s*\.text-muted\s*\{[^}]*flex-shrink:\s*0/s
      );
    });
  });

  it('highlights active thread by phone key instead of numeric contact id', async () => {
    const phoneThread = {
      contact_id: 999,
      from: '+15551640504',
      first_name: 'Jane',
      last_name: 'Doe',
      body: 'Hello',
      created_at: moment().toISOString(),
    };
    const selectedThread = {
      contact_id: 123,
      from: '+15551640504',
      first_name: 'Jane',
      last_name: 'Doe',
    };

    await wrapper.setProps({
      thread: phoneThread,
      selectedThread,
    });

    expect(wrapper.classes()).toContain('active');
  });
});
