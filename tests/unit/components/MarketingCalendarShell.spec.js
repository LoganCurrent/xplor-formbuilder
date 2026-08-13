import MarketingCalendarShell from '@/components/Calendar/MarketingCalendarShell.vue';
import EventBus from '@/event-bus';
import {
  MARKETING_CALENDAR_EVENTS,
  emitOpenScheduledEmail,
  resetMarketingCalendarShellEventsStateForTests,
  subscribeMarketingCalendarShellEvents,
  unsubscribeMarketingCalendarShellEvents,
} from '@/utils/marketingCalendarEvents';
import { shallowMount } from '@vue/test-utils';
import { createDefaultMocks } from 'tests/test-helpers';
import flushPromises from 'flush-promises';
import { nextTick } from 'vue';

jest.mock('@/event-bus', () => ({
  $on: jest.fn(),
  $off: jest.fn(),
  $emit: jest.fn(),
}));
jest.mock('@/utils/vue3-upgrade', () => ({
  useRouter: jest.fn(),
  useRoute: jest.fn(),
}));
jest.mock('vuex', () => ({ useStore: jest.fn() }));

import { useRoute, useRouter } from '@/utils/vue3-upgrade';
import { useStore } from 'vuex';

function mountShellWithTabs(mocksOpts, routePath = '/calendar/list') {
  useRoute.mockReturnValue({ path: routePath, query: { type: 'emails' } });

  return shallowMount(MarketingCalendarShell, {
    global: {
      ...mocksOpts.global,
      stubs: {
        ApolloTabs: {
          props: ['modelValue'],
          template:
            '<div><button data-testid="tab-change" @click="$emit(\'change\', \'calendar\')">Tab</button></div>',
        },
        ApolloTab: true,
      },
    },
    ...mocksOpts,
  });
}

describe('MarketingCalendarShell.vue', () => {
  let routerReplace;
  let mocksOpts;

  beforeEach(() => {
    jest.clearAllMocks();
    routerReplace = jest.fn().mockResolvedValue(undefined);
    useRouter.mockReturnValue({
      push: jest.fn(),
      replace: routerReplace,
      afterEach: jest.fn(),
    });
    useRoute.mockReturnValue({
      path: '/calendar/list',
      query: { type: 'emails' },
    });
    useStore.mockReturnValue({
      state: { user: { current_account: { franchise: false } } },
      getters: { featureFlags: {}, contextAccount: { franchise: false } },
    });
    mocksOpts = createDefaultMocks();
    resetMarketingCalendarShellEventsStateForTests();
  });

  it('renders slot content and emits create email', async () => {
    const handlers = { onOpenScheduledEmail: jest.fn() };
    subscribeMarketingCalendarShellEvents(handlers);

    const wrapper = shallowMount(MarketingCalendarShell, {
      slots: { default: '<div data-testid="shell-slot" />' },
      ...mocksOpts,
    });

    expect(wrapper.find('[data-testid="shell-slot"]').exists()).toBe(true);
    await wrapper.find('[data-test-create-email-button]').trigger('click');
    expect(EventBus.$emit).toHaveBeenCalledWith(
      MARKETING_CALENDAR_EVENTS.OPEN_SCHEDULED_EMAIL,
      { corporate: false }
    );

    unsubscribeMarketingCalendarShellEvents(handlers);
  });

  it('queues create email until a shell child subscribes', () => {
    emitOpenScheduledEmail(false);
    expect(EventBus.$emit).not.toHaveBeenCalled();

    const handlers = { onOpenScheduledEmail: jest.fn() };
    subscribeMarketingCalendarShellEvents(handlers);

    expect(handlers.onOpenScheduledEmail).toHaveBeenCalledWith({
      corporate: false,
    });

    unsubscribeMarketingCalendarShellEvents(handlers);
  });

  it('preserves queued actions when subscribers unmount before the next child mounts', () => {
    emitOpenScheduledEmail(false);

    unsubscribeMarketingCalendarShellEvents({
      onOpenScheduledEmail: jest.fn(),
    });

    const calendarHandlers = { onOpenScheduledEmail: jest.fn() };
    subscribeMarketingCalendarShellEvents(calendarHandlers);

    expect(calendarHandlers.onOpenScheduledEmail).toHaveBeenCalledWith({
      corporate: false,
    });

    unsubscribeMarketingCalendarShellEvents(calendarHandlers);
  });

  it('allows tab changes after navigation is rejected', async () => {
    routerReplace
      .mockRejectedValueOnce(new Error('Navigation aborted'))
      .mockResolvedValueOnce(undefined);

    useRoute.mockReturnValue({ path: '/calendar', query: {} });

    const wrapper = shallowMount(MarketingCalendarShell, {
      global: {
        ...mocksOpts.global,
        stubs: {
          ApolloTabs: {
            props: ['modelValue'],
            template:
              '<div><button data-testid="emails-tab" @click="$emit(\'change\', \'emails\')">Emails</button></div>',
          },
          ApolloTab: true,
        },
      },
      ...mocksOpts,
    });

    await wrapper
      .getComponent({ name: 'ApolloTabs' })
      .vm.$emit('change', 'emails');
    await wrapper.vm.$nextTick();

    expect(routerReplace).toHaveBeenCalledTimes(1);
    expect(wrapper.vm.tab).toBe('calendar');

    await wrapper
      .getComponent({ name: 'ApolloTabs' })
      .vm.$emit('change', 'emails');
    await wrapper.vm.$nextTick();

    expect(routerReplace).toHaveBeenCalledTimes(2);
  });

  it('cancels in-flight tab navigation when the current route tab is clicked again', async () => {
    let resolveNavigation;
    const route = { path: '/calendar', query: {} };
    useRoute.mockReturnValue(route);
    routerReplace.mockImplementation((to) => {
      return new Promise((resolve) => {
        resolveNavigation = () => {
          if (typeof to === 'object' && to.path === '/calendar/list') {
            route.path = '/calendar/list';
            route.query = { type: 'emails' };
          }

          resolve();
        };
      });
    });

    const wrapper = shallowMount(MarketingCalendarShell, {
      global: {
        ...mocksOpts.global,
        stubs: {
          ApolloTabs: {
            props: ['modelValue'],
            template: `<div>
              <button data-testid="emails-tab" @click="$emit('change', 'emails')">Emails</button>
              <button data-testid="calendar-tab" @click="$emit('change', 'calendar')">Calendar</button>
            </div>`,
          },
          ApolloTab: true,
        },
      },
      ...mocksOpts,
    });

    await wrapper
      .getComponent({ name: 'ApolloTabs' })
      .vm.$emit('change', 'emails');
    await wrapper.vm.$nextTick();

    expect(
      wrapper.getComponent({ name: 'ApolloTabs' }).props('modelValue')
    ).toBe('emails');

    await wrapper
      .getComponent({ name: 'ApolloTabs' })
      .vm.$emit('change', 'calendar');
    await wrapper.vm.$nextTick();

    expect(
      wrapper.getComponent({ name: 'ApolloTabs' }).props('modelValue')
    ).toBe('calendar');
    expect(wrapper.vm.isNavigating).toBe(false);

    resolveNavigation();
    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();

    expect(routerReplace).toHaveBeenCalledTimes(2);
    expect(routerReplace).toHaveBeenLastCalledWith('/calendar');
    expect(
      wrapper.getComponent({ name: 'ApolloTabs' }).props('modelValue')
    ).toBe('calendar');
  });

  it('does not revert a newer completed tab navigation when an older one is canceled', async () => {
    let resolveFirstNavigation;
    let navigationCount = 0;
    const route = { path: '/calendar/list', query: { type: 'emails' } };
    useRoute.mockReturnValue(route);
    routerReplace.mockImplementation((to) => {
      navigationCount++;

      if (typeof to === 'string' && to === '/calendar' && navigationCount > 1) {
        route.path = '/calendar';
        route.query = {};
        return Promise.resolve();
      }

      return new Promise((resolve) => {
        resolveFirstNavigation = () => {
          route.path = '/calendar';
          route.query = {};
          resolve();
        };
      });
    });

    const wrapper = shallowMount(MarketingCalendarShell, {
      global: {
        ...mocksOpts.global,
        stubs: {
          ApolloTabs: {
            props: ['modelValue'],
            template: `<div>
              <button data-testid="emails-tab" @click="$emit('change', 'emails')">Emails</button>
              <button data-testid="calendar-tab" @click="$emit('change', 'calendar')">Calendar</button>
            </div>`,
          },
          ApolloTab: true,
        },
      },
      ...mocksOpts,
    });

    await wrapper
      .getComponent({ name: 'ApolloTabs' })
      .vm.$emit('change', 'calendar');
    await wrapper.vm.$nextTick();

    await wrapper
      .getComponent({ name: 'ApolloTabs' })
      .vm.$emit('change', 'emails');
    await wrapper.vm.$nextTick();

    await wrapper
      .getComponent({ name: 'ApolloTabs' })
      .vm.$emit('change', 'calendar');
    await wrapper.vm.$nextTick();
    await wrapper.vm.$nextTick();

    expect(route.path).toBe('/calendar');
    expect(routerReplace).toHaveBeenCalledTimes(2);
    expect(routerReplace).toHaveBeenLastCalledWith('/calendar');

    resolveFirstNavigation();
    await flushPromises();
    await nextTick();

    expect(route.path).toBe('/calendar');
    expect(routerReplace).toHaveBeenCalledTimes(2);
    expect(routerReplace).not.toHaveBeenCalledWith({
      path: '/calendar/list',
      query: { type: 'emails' },
    });
  });

  it('shows the target tab while create actions stay aligned with the current route', async () => {
    let resolveNavigation;
    routerReplace.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveNavigation = resolve;
        })
    );

    useRoute.mockReturnValue({ path: '/calendar', query: {} });

    const wrapper = mountShellWithTabs(mocksOpts, '/calendar');

    await wrapper
      .getComponent({ name: 'ApolloTabs' })
      .vm.$emit('change', 'emails');
    await wrapper.vm.$nextTick();

    expect(wrapper.vm.tab).toBe('calendar');
    expect(wrapper.find('[data-test-create-email-button]').isVisible()).toBe(
      false
    );
    expect(
      wrapper.getComponent({ name: 'ApolloTabs' }).props('modelValue')
    ).toBe('emails');

    resolveNavigation();
    await wrapper.vm.$nextTick();
  });

  it('keeps queued create actions during rejected tab navigation', async () => {
    routerReplace.mockRejectedValueOnce(new Error('Navigation aborted'));
    emitOpenScheduledEmail(false);

    const wrapper = mountShellWithTabs(mocksOpts, '/calendar/list');
    await wrapper
      .getComponent({ name: 'ApolloTabs' })
      .vm.$emit('change', 'calendar');
    await wrapper.vm.$nextTick();

    expect(wrapper.vm.tab).toBe('emails');

    const handlers = { onOpenScheduledEmail: jest.fn() };
    subscribeMarketingCalendarShellEvents(handlers);
    expect(handlers.onOpenScheduledEmail).toHaveBeenCalledWith({
      corporate: false,
    });
    unsubscribeMarketingCalendarShellEvents(handlers);
  });
});
