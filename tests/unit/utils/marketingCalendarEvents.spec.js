import EventBus from '@/event-bus';
import {
  createTaskPhoneShellHandlers,
  emitOpenScheduledEmail,
  installMarketingCalendarShellRouteCleanup,
  resetMarketingCalendarShellEventsStateForTests,
  subscribeMarketingCalendarShellEvents,
  unsubscribeMarketingCalendarShellEvents,
  useMarketingCalendarShellEvents,
} from '@/utils/marketingCalendarEvents';
import { mount } from '@vue/test-utils';
import { defineComponent } from 'vue';

jest.mock('@/event-bus', () => ({
  $on: jest.fn(),
  $off: jest.fn(),
  $emit: jest.fn(),
}));

describe('useMarketingCalendarShellEvents', () => {
  const wrappers = [];

  beforeEach(() => {
    jest.clearAllMocks();
    resetMarketingCalendarShellEventsStateForTests();
  });

  afterEach(() => {
    wrappers.splice(0).forEach((wrapper) => wrapper.unmount());
  });

  it('does not subscribe when enabled getter returns false', () => {
    const wrapper = mount(
      defineComponent({
        props: { shellless: { type: Boolean, default: false } },
        setup(componentProps) {
          useMarketingCalendarShellEvents(() => componentProps.shellless, {
            onOpenScheduledEmail: jest.fn(),
          });
          return () => null;
        },
      }),
      { props: { shellless: false } }
    );
    wrappers.push(wrapper);

    expect(EventBus.$on).not.toHaveBeenCalled();
  });

  it('subscribes when enabled getter returns true', () => {
    const wrapper = mount(
      defineComponent({
        props: { shellless: { type: Boolean, default: false } },
        setup(componentProps) {
          useMarketingCalendarShellEvents(() => componentProps.shellless, {
            onOpenScheduledEmail: jest.fn(),
          });
          return () => null;
        },
      }),
      { props: { shellless: true } }
    );
    wrappers.push(wrapper);

    expect(EventBus.$on).toHaveBeenCalled();
  });
});

describe('createTaskPhoneShellHandlers', () => {
  it('binds bare method handlers to the component instance', () => {
    const vm = {
      corporate: false,
      scheduled: { email: false },
      handleOpenScheduledEmail({ corporate }) {
        this.corporate = corporate;
        this.scheduled.email = true;
      },
    };

    const handlers = createTaskPhoneShellHandlers(
      vm,
      vm.handleOpenScheduledEmail
    );

    handlers.onOpenScheduledEmail({ corporate: true });

    expect(vm.corporate).toBe(true);
    expect(vm.scheduled.email).toBe(true);
  });
});

describe('marketing calendar shell event queue', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetMarketingCalendarShellEventsStateForTests();
  });

  it('queues shell events until a subscriber mounts', () => {
    const handlers = { onOpenScheduledEmail: jest.fn() };

    emitOpenScheduledEmail(false);
    expect(EventBus.$emit).not.toHaveBeenCalled();

    subscribeMarketingCalendarShellEvents(handlers);
    expect(handlers.onOpenScheduledEmail).toHaveBeenCalledWith({
      corporate: false,
    });

    unsubscribeMarketingCalendarShellEvents(handlers);
  });
});

describe('installMarketingCalendarShellRouteCleanup', () => {
  beforeEach(() => {
    resetMarketingCalendarShellEventsStateForTests();
  });

  it('clears queued shell events when leaving calendar routes', () => {
    let afterEachHandler;
    const router = {
      afterEach: jest.fn((handler) => {
        afterEachHandler = handler;
      }),
    };

    installMarketingCalendarShellRouteCleanup(router);
    emitOpenScheduledEmail(false);

    afterEachHandler({ path: '/settings' }, { path: '/calendar/list' });

    const handlers = { onOpenScheduledEmail: jest.fn() };
    subscribeMarketingCalendarShellEvents(handlers);

    expect(handlers.onOpenScheduledEmail).not.toHaveBeenCalled();
    unsubscribeMarketingCalendarShellEvents(handlers);
  });

  it('keeps queued shell events when switching calendar tabs', () => {
    let afterEachHandler;
    const router = {
      afterEach: jest.fn((handler) => {
        afterEachHandler = handler;
      }),
    };

    installMarketingCalendarShellRouteCleanup(router);
    emitOpenScheduledEmail(false);

    afterEachHandler({ path: '/calendar' }, { path: '/calendar/list' });

    const handlers = { onOpenScheduledEmail: jest.fn() };
    subscribeMarketingCalendarShellEvents(handlers);

    expect(handlers.onOpenScheduledEmail).toHaveBeenCalledWith({
      corporate: false,
    });
    unsubscribeMarketingCalendarShellEvents(handlers);
  });
});
