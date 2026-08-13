import { shallowMount } from '@vue/test-utils';
import { waitFor } from '@testing-library/vue';
import { createRouter, createMemoryHistory } from 'vue-router';
import flushPromises from 'flush-promises';
import CalendarListWrapper from '@/components/Calendar/CalendarListWrapper.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');

jest.mock('@/utils/vue3-upgrade', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn() }),
  useRoute: () => ({ path: '', query: {} }),
}));

jest.mock('@/utils/useCalendarListRedirect', () => ({
  useCalendarListRedirect: () => {
    const { ref } = require('vue');
    return { redirected: ref(false) };
  },
}));

async function createTestRouter(routeOverrides = {}) {
  const routes = [
    {
      path: '/calendar',
      name: 'calendar',
      component: { template: '<div/>' },
    },
  ];
  let router;
  router = createRouter({
    history: createMemoryHistory(),
    routes,
  });

  await router.push({ path: '/calendar', query: routeOverrides.query || {} });
  return router;
}

// Mock the store module
jest.mock('@/store', () => ({
  getters: {
    featureFlags: {
      automationsDropdownMenu: false,
    },
  },
}));

jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  getCalendarItems: () => Promise.resolve({ items: [] }),
  getScheduledEmails: () =>
    Promise.resolve({
      items: [],
      pagination: { current_page: 1, last_page: 1, total: 0 },
    }),
  getCampaignsSmall: () => Promise.resolve({ campaigns: [] }),
}));
jest.mock('configcat-js', () => ({
  getClient: jest.fn(),
  PollingMode: {},
}));

describe('CalendarListWrapper.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    setupIntegrationsAuthAxiosGet({
      'accounts/team': {
        multi: [],
        members: [
          {
            id: 201,
            email: 'jane.smith@example.com',
            first_name: 'Jane',
            last_name: 'Smith',
          },
        ],
      },
    });
    mocksOpts = createDefaultMocks();
    delete mocksOpts.mocks.$route;
    delete mocksOpts.mocks.$router;
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    jest.resetAllMocks();
  });

  it('Should show the calendar list', async () => {
    const router = await createTestRouter();
    const stubs = {
      CalendarList: true,
    };
    const wrapper = shallowMount(CalendarListWrapper, {
      global: {
        plugins: [router],
        ...mocksOpts.global,
        stubs,
      },
    });

    await flushPromises();
    await nextTick();

    await waitFor(() => {
      expect(wrapper.find('[data-testid="calendar-list"]').exists()).toBe(true);
    });
  });
});
