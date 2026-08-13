import { render, screen, waitFor } from '@testing-library/vue';
import { shallowMount } from '@vue/test-utils';
import authAxios from '@/api/AuthAxios';
import AllContacts from '@/components/Contacts/AllContacts.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';
jest.mock('@/utils/vue3-upgrade', () => {
  const actual = jest.requireActual('@/utils/vue3-upgrade');
  return {
    ...actual,
    useRoute: () => ({
      path: '/contacts',
      query: {},
    }),
    useRouter: () => ({
      push: jest.fn(),
      replace: jest.fn(),
      go: jest.fn(),
    }),
  };
});

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('AllContacts.vue', () => {
  let wrapper;

  const getMockSegments = () => ({
    segments: {
      all: 100,
      subscribed: 80,
      last_30: 20,
      unsubscribed: 10,
      archived: 5,
    },
  });

  const createMocks = () => {
    const mocksOpts = createDefaultMocks({});

    return mocksOpts;
  };

  const componentStubs = {
    // Must render slots so header tabs (Archived, etc.) appear in the default slot
    BrandbotAppView: {
      template:
        '<div><aside><slot name="sidebar" /></aside><main><slot /></main></div>',
    },
    ContactsSidebar: true,
    Subscribed: true,
    All: true,
    Last30: true,
    Unsubscribed: true,
    Archived: {
      template: '<div data-testid="archived-component" />',
    },
    AddContacts: true,
    UnsubscribeContacts: true,
  };

  const renderComponent = () => {
    const mocksOpts = createMocks();

    wrapper = render(AllContacts, {
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        stubs: {
          ...mocksOpts.global.stubs,
          ...componentStubs,
        },
      },
    });
    return wrapper;
  };

  const createShallowWrapper = () => {
    const mocksOpts = createMocks();

    return shallowMount(AllContacts, {
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        stubs: {
          ...mocksOpts.global.stubs,
          ...componentStubs,
        },
      },
    });
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'contacts/segments': getMockSegments(),
      'contacts/lists/list-groups': { list_groups: [] },
    });

    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    if (wrapper) {
      wrapper.unmount();
      wrapper = null;
    }
  });

  describe('Archived tab', () => {
    it('should show Archived tab', async () => {
      renderComponent();

      await waitFor(() => {
        expect(screen.getByText('Archived')).toBeInTheDocument();
      });

      const archivedTab = screen.getByText('Archived');
      expect(archivedTab).toBeInTheDocument();
    });

    it('should render Archived component when tab is clicked', async () => {
      const shallowWrapper = createShallowWrapper();

      shallowWrapper.vm.segments = getMockSegments().segments;
      await nextTick();

      shallowWrapper.vm.toggleTab('archived');

      await nextTick();

      expect(shallowWrapper.vm.filters.archived).toBe(true);
      expect(shallowWrapper.vm.filters.all).toBe(false);
      expect(
        shallowWrapper.find('[data-testid="archived-component"]').exists()
      ).toBe(true);

      shallowWrapper.unmount();
    });

    it('should render Archived component when archived filter is active', async () => {
      const shallowWrapper = createShallowWrapper();

      shallowWrapper.vm.segments = getMockSegments().segments;
      shallowWrapper.vm.filters = {
        ...shallowWrapper.vm.filters,
        all: false,
        archived: true,
      };
      await nextTick();

      expect(
        shallowWrapper.find('[data-testid="archived-component"]').exists()
      ).toBe(true);

      shallowWrapper.unmount();
    });
  });
});
