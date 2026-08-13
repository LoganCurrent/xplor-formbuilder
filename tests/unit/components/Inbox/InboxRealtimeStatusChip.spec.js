import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import InboxRealtimeStatusChip from '@/components/Inbox/InboxRealtimeStatusChip.vue';
import { REALTIME_STATUS_LIVE_VISIBLE_MS } from '@/utils/inbox-realtime/useInboxRealtimeState';

describe('InboxRealtimeStatusChip.vue', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('renders "Reconnecting…" when status is reconnecting', () => {
    const wrapper = mount(InboxRealtimeStatusChip, {
      props: { status: 'reconnecting' },
    });

    expect(wrapper.text()).toBe('Reconnecting…');
    expect(
      wrapper.find('[data-testid="inbox-realtime-status-chip"]').exists()
    ).toBe(true);

    wrapper.unmount();
  });

  it('renders "Live" when status is live and hides after 3s', async () => {
    jest.useFakeTimers();
    const wrapper = mount(InboxRealtimeStatusChip, {
      props: { status: 'live' },
    });

    expect(wrapper.text()).toBe('Live');
    expect(
      wrapper.find('[data-testid="inbox-realtime-status-chip"]').exists()
    ).toBe(true);

    jest.advanceTimersByTime(REALTIME_STATUS_LIVE_VISIBLE_MS);
    await nextTick();

    expect(
      wrapper.find('[data-testid="inbox-realtime-status-chip"]').exists()
    ).toBe(false);
    expect(wrapper.text()).toBe('');

    wrapper.unmount();
  });

  it('renders nothing when status is hidden', () => {
    const wrapper = mount(InboxRealtimeStatusChip, {
      props: { status: 'hidden' },
    });

    expect(
      wrapper.find('[data-testid="inbox-realtime-status-chip"]').exists()
    ).toBe(false);
    expect(wrapper.text()).toBe('');

    wrapper.unmount();
  });
});
