import { ref, watchEffect, computed } from 'vue';
import { useRouter, useRoute } from '@/utils/vue3-upgrade';

const TASKS_REDIRECT_PATH = '/sales/tasks';

/**
 * Handles redirect from /calendar/list?type=tasks to /sales/tasks.
 * Returns { redirected } - true while deciding or redirecting, false when showing the list.
 * Uses computed for route.query so watchEffect re-runs on route changes.
 *
 * @param {object} [options] - For testing: pass { getRouter, getRoute } to inject router/route
 */
export function useCalendarListRedirect(options = {}) {
  const getRouter = options.getRouter ?? useRouter;
  const getRoute = options.getRoute ?? useRoute;

  const router = getRouter();
  const route = getRoute();
  const redirected = ref(true);

  const routeQueryType = computed(() => route?.query?.type);

  watchEffect(() => {
    if (routeQueryType.value === 'tasks') {
      router.replace(TASKS_REDIRECT_PATH);
    } else {
      redirected.value = false;
    }
  });

  return { redirected };
}

export { TASKS_REDIRECT_PATH };
