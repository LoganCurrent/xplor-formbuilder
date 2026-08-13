import EventBus from '@/event-bus';
import { onBeforeUnmount, onMounted, toValue } from 'vue';

export const MARKETING_CALENDAR_EVENTS = {
  OPEN_SCHEDULED_EMAIL: 'marketing-calendar.open-scheduled-email',
  OPEN_TASK_SIDEBAR: 'marketing-calendar.open-task-sidebar',
  OPEN_PHONE_SIDEBAR: 'marketing-calendar.open-phone-sidebar',
};

const SHELL_EVENT_BINDINGS = [
  [MARKETING_CALENDAR_EVENTS.OPEN_SCHEDULED_EMAIL, 'onOpenScheduledEmail'],
  [MARKETING_CALENDAR_EVENTS.OPEN_TASK_SIDEBAR, 'onOpenTaskSidebar'],
  [MARKETING_CALENDAR_EVENTS.OPEN_PHONE_SIDEBAR, 'onOpenPhoneSidebar'],
];

const SHELL_EVENT_HANDLER_BY_EVENT = Object.fromEntries(SHELL_EVENT_BINDINGS);

let shellSubscriberCount = 0;
const pendingShellEvents = [];
let routeCleanupInstalled = false;

function isMarketingCalendarRoute(path) {
  return path === '/calendar' || path.startsWith('/calendar/list');
}

export function installMarketingCalendarShellRouteCleanup(router) {
  if (routeCleanupInstalled || !router?.afterEach) {
    return;
  }

  routeCleanupInstalled = true;
  router.afterEach((to, from) => {
    if (
      isMarketingCalendarRoute(from.path) &&
      !isMarketingCalendarRoute(to.path)
    ) {
      clearPendingMarketingCalendarShellEvents();
    }
  });
}

export function resetMarketingCalendarShellEventsStateForTests() {
  routeCleanupInstalled = false;
  shellSubscriberCount = 0;
  clearPendingMarketingCalendarShellEvents();
}

function bindShellEvents(busMethod, handlers) {
  SHELL_EVENT_BINDINGS.forEach(([event, key]) => {
    if (handlers[key]) {
      EventBus[busMethod](event, handlers[key]);
    }
  });
}

export function getMarketingCalendarCreateOptions(account) {
  const values = [
    { name: 'Scheduled Email', icon: 'envelope', value: 'scheduled_email' },
    { name: 'Task', icon: 'clipboard', value: 'scheduled_task' },
    {
      name: 'Phone Call Reminder',
      icon: 'phone',
      value: 'scheduled_phone_call',
    },
  ];

  if (account?.franchise) {
    values.push({
      name: 'Pushed Corporate Email',
      icon: 'open-rect-arrow-in',
      value: 'scheduled_corporate_email',
    });
  }

  return values;
}

function emitShellEvent(event, payload) {
  if (shellSubscriberCount > 0) {
    EventBus.$emit(event, payload);
    return;
  }

  pendingShellEvents.push({ event, payload });
}

function flushPendingShellEvents(handlers) {
  pendingShellEvents.forEach(({ event, payload }) => {
    const handlerKey = SHELL_EVENT_HANDLER_BY_EVENT[event];
    if (handlerKey && handlers[handlerKey]) {
      handlers[handlerKey](payload);
    }
  });
}

export function clearPendingMarketingCalendarShellEvents() {
  pendingShellEvents.length = 0;
}

export function emitOpenScheduledEmail(corporate = false) {
  emitShellEvent(MARKETING_CALENDAR_EVENTS.OPEN_SCHEDULED_EMAIL, { corporate });
}

export function emitOpenTaskSidebar(taskId = null) {
  emitShellEvent(MARKETING_CALENDAR_EVENTS.OPEN_TASK_SIDEBAR, { taskId });
}

export function emitOpenPhoneSidebar(taskId = null) {
  emitShellEvent(MARKETING_CALENDAR_EVENTS.OPEN_PHONE_SIDEBAR, { taskId });
}

export function createTaskPhoneShellHandlers(vm, onOpenScheduledEmail) {
  return {
    onOpenScheduledEmail: (payload) => onOpenScheduledEmail.call(vm, payload),
    onOpenTaskSidebar: ({ taskId }) => {
      vm.show_tasks_sidebar = true;
      vm.scheduledTaskId = taskId;
    },
    onOpenPhoneSidebar: ({ taskId }) => {
      vm.show_phone_sidebar = true;
      vm.scheduledTaskId = taskId;
    },
  };
}

export function subscribeMarketingCalendarShellEvents(handlers) {
  const shouldFlush =
    shellSubscriberCount === 0 && pendingShellEvents.length > 0;

  bindShellEvents('$on', handlers);
  shellSubscriberCount++;

  if (shouldFlush) {
    flushPendingShellEvents(handlers);
    clearPendingMarketingCalendarShellEvents();
  }
}

export function unsubscribeMarketingCalendarShellEvents(handlers) {
  bindShellEvents('$off', handlers);
  shellSubscriberCount = Math.max(0, shellSubscriberCount - 1);
}

export function useMarketingCalendarShellEvents(enabled, handlers) {
  onMounted(() => {
    if (toValue(enabled)) {
      subscribeMarketingCalendarShellEvents(handlers);
    }
  });

  onBeforeUnmount(() => {
    if (toValue(enabled)) {
      unsubscribeMarketingCalendarShellEvents(handlers);
    }
  });
}

export const marketingCalendarShelllessMixin = {
  mounted() {
    if (!this.shellless || !this.getMarketingCalendarShellHandlers) {
      return;
    }

    this._marketingCalendarShellHandlers =
      this.getMarketingCalendarShellHandlers();
    subscribeMarketingCalendarShellEvents(this._marketingCalendarShellHandlers);
  },
  beforeUnmount() {
    if (this._marketingCalendarShellHandlers) {
      unsubscribeMarketingCalendarShellEvents(
        this._marketingCalendarShellHandlers
      );
    }
  },
};
