import { shallowMount } from '@vue/test-utils';
import {
  useCalendarListRedirect,
  TASKS_REDIRECT_PATH,
} from '@/utils/useCalendarListRedirect';

jest.mock('@/utils/vue3-upgrade', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useRoute: () => ({ path: '', query: {} }),
}));

describe('useCalendarListRedirect', () => {
  it('calls router.replace with /sales/tasks when route has query type=tasks', () => {
    const replace = jest.fn();
    const getRouter = () => ({ replace });
    const getRoute = () => ({ query: { type: 'tasks' } });

    const TestComponent = {
      setup() {
        return useCalendarListRedirect({ getRouter, getRoute });
      },
      template: '<div v-if="!redirected">content</div>',
    };

    shallowMount(TestComponent);

    expect(replace).toHaveBeenCalledWith(TASKS_REDIRECT_PATH);
  });

  it('sets redirected to false when route does not have type=tasks', () => {
    const replace = jest.fn();
    const getRouter = () => ({ replace });
    const getRoute = () => ({ query: {} });

    const TestComponent = {
      setup() {
        return useCalendarListRedirect({ getRouter, getRoute });
      },
      template: '<div v-if="!redirected">content</div>',
    };

    const wrapper = shallowMount(TestComponent);

    expect(replace).not.toHaveBeenCalled();
    expect(wrapper.find('div').exists()).toBe(true);
  });
});
