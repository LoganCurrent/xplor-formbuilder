import { shallowMount } from '@vue/test-utils';
import Inbox from '@/components/Inbox/Inbox.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import { nextTick, reactive } from 'vue';
import { createStore } from 'vuex';
import { inboxRealtimeClient } from '@/utils/inbox-realtime/inboxRealtimeClient';
import { resolveAccountUuid } from '@/utils/inbox-realtime/accountUuidResolver';

jest.mock('@/utils/inbox-realtime/inboxRealtimeClient', () => ({
  inboxRealtimeClient: {
    start: jest.fn().mockResolvedValue(undefined),
    stop: jest.fn(),
    setSubscribedListener: jest.fn(),
  },
}));

jest.mock('@/utils/inbox-realtime/accountUuidResolver', () => ({
  resolveAccountUuid: jest.fn().mockResolvedValue('test-account-uuid'),
}));

const flushPromises = () => new Promise((resolve) => setTimeout(resolve, 0));

function createInboxTestStore(storeOverrides = {}) {
  const { state = {}, getters: getterOverrides = {}, featureFlags = {} } =
    storeOverrides;

  const mergedFeatureFlags = {
    inboxRealtimeEnabled: null,
    inboxViewportHeightFixEnabled: false,
    ...featureFlags,
  };

  const baseGetters = {
    featureFlags: (s) => s.featureFlags,
    routeAccountId: (s) => s.routeAccountId ?? null,
    contextAccount: (s) => s.user?.current_account ?? null,
    accountContextId: (s) => s.user?.current_account?.id ?? null,
    brandName: () => 'Test Brand',
    isBrandBotAdmin: () => true,
    isCampaignSuperUser: () => true,
    isHQ: () => true,
    campaignsToAutomationsText: () => 'Automation',
    currentTimezone: () => 'UTC',
  };

  const getters = { ...baseGetters };
  for (const [key, value] of Object.entries(getterOverrides)) {
    getters[key] = typeof value === 'function' ? value : () => value;
  }

  return createStore({
    state: {
      user: {
        is_super: false,
        current_account: {
          id: 7,
          uuid: 'test-account-uuid',
          franchises: [],
        },
        ...state.user,
      },
      featureFlags: mergedFeatureFlags,
      routeAccountId: state.routeAccountId ?? null,
    },
    getters,
  });
}

describe('Inbox.vue', () => {
  let wrapper;
  let resizeObserverCallback;
  let mutationObserverCallback;
  let appElement;

  const mountInbox = async (mocks = {}, storeOverrides = {}) => {
    const store = createInboxTestStore(storeOverrides);
    const mocksOpts = createDefaultMocks(storeOverrides, {
      ...mocks,
      $store: mocks.$store ?? store,
    });
    wrapper = shallowMount(Inbox, {
      global: {
        ...mocksOpts.global,
        mocks: mocksOpts.mocks,
        plugins: [store],
      },
      stubs: ['Conversations', 'KeywordReplies'],
    });
    await nextTick();
    await nextTick();
    return wrapper;
  };

  beforeEach(() => {
    jest.clearAllMocks();
    appElement = document.createElement('div');
    appElement.id = 'app';
    document.body.appendChild(appElement);

    appElement.getBoundingClientRect = jest.fn(() => ({
      top: 112,
      left: 0,
      right: 0,
      bottom: 0,
      width: 0,
      height: 0,
      x: 0,
      y: 112,
    }));

    window.ResizeObserver = jest.fn((callback) => {
      resizeObserverCallback = callback;
      return {
        observe: jest.fn(),
        disconnect: jest.fn(),
      };
    });

    window.MutationObserver = jest.fn((callback) => {
      mutationObserverCallback = callback;
      return {
        observe: jest.fn(),
        disconnect: jest.fn(),
      };
    });
  });

  afterEach(() => {
    wrapper?.unmount();
    appElement?.remove();
    document.documentElement.classList.remove('inbox-route-active');
    document.body.classList.remove('inbox-route-active');
  });

  it('positions the inbox from #app viewport top plus legacy navbar offset', async () => {
    await mountInbox({ $isGrowthHubActive: false });

    expect(wrapper.vm.$el.style.top).toBe('164px');
  });

  it('omits legacy navbar offset when Growth Hub is active', async () => {
    await mountInbox({ $isGrowthHubActive: true });

    expect(wrapper.vm.$el.style.top).toBe('112px');
  });

  it('repositions when #app class changes without a resize', async () => {
    await mountInbox({ $isGrowthHubActive: true });

    appElement.getBoundingClientRect.mockReturnValue({
      top: 64,
      left: 0,
      right: 0,
      bottom: 0,
      width: 0,
      height: 0,
      x: 0,
      y: 64,
    });

    mutationObserverCallback();
    expect(wrapper.vm.$el.style.top).toBe('64px');
  });

  it('still repositions when #app border-box size changes', async () => {
    await mountInbox({ $isGrowthHubActive: true });

    appElement.getBoundingClientRect.mockReturnValue({
      top: 48,
      left: 0,
      right: 0,
      bottom: 0,
      width: 0,
      height: 0,
      x: 0,
      y: 48,
    });

    resizeObserverCallback();
    expect(wrapper.vm.$el.style.top).toBe('48px');
  });

  it('observes #app class attribute changes', async () => {
    await mountInbox();

    const mutationObserverInstance =
      window.MutationObserver.mock.results[0].value;
    expect(mutationObserverInstance.observe).toHaveBeenCalledWith(appElement, {
      attributes: true,
      attributeFilter: ['class'],
    });
  });

  it('disconnects resize and mutation observers on unmount', async () => {
    await mountInbox();

    const resizeObserverInstance = window.ResizeObserver.mock.results[0].value;
    const mutationObserverInstance =
      window.MutationObserver.mock.results[0].value;

    wrapper.unmount();

    expect(resizeObserverInstance.disconnect).toHaveBeenCalled();
    expect(mutationObserverInstance.disconnect).toHaveBeenCalled();
  });

  const setVisualViewport = (value) => {
    const original = Object.getOwnPropertyDescriptor(window, 'visualViewport');
    Object.defineProperty(window, 'visualViewport', {
      configurable: true,
      value,
    });
    return () => {
      if (original) {
        Object.defineProperty(window, 'visualViewport', original);
      } else {
        delete window.visualViewport;
      }
    };
  };

  const viewportFixOn = {
    featureFlags: { inboxViewportHeightFixEnabled: true },
  };

  it('pins the panel height to window.innerHeight when visualViewport is unavailable', async () => {
    const restoreVisualViewport = setVisualViewport(undefined);
    const originalInnerHeight = window.innerHeight;
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      writable: true,
      value: 800,
    });

    await mountInbox({ $isGrowthHubActive: false }, viewportFixOn);

    // top = 112 (#app) + 52 (legacy navbar offset); height = 800 - 164
    expect(wrapper.vm.$el.style.top).toBe('164px');
    expect(wrapper.vm.$el.style.height).toBe('636px');

    window.innerHeight = originalInnerHeight;
    restoreVisualViewport();
  });

  it('prefers visualViewport height so the list survives the iOS toolbar', async () => {
    const visualViewport = {
      height: 500,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    };
    const restoreVisualViewport = setVisualViewport(visualViewport);

    await mountInbox({ $isGrowthHubActive: true }, viewportFixOn);

    // top = 112 (Growth Hub omits the legacy offset); height = 500 - 112
    expect(wrapper.vm.$el.style.top).toBe('112px');
    expect(wrapper.vm.$el.style.height).toBe('388px');
    expect(visualViewport.addEventListener).toHaveBeenCalledWith(
      'resize',
      expect.any(Function)
    );

    wrapper.unmount();
    expect(visualViewport.removeEventListener).toHaveBeenCalledWith(
      'resize',
      expect.any(Function)
    );

    restoreVisualViewport();
  });

  it('clamps the panel height to zero when the offset exceeds the viewport', async () => {
    const restoreVisualViewport = setVisualViewport(undefined);
    const originalInnerHeight = window.innerHeight;
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      writable: true,
      value: 100,
    });

    await mountInbox({ $isGrowthHubActive: false }, viewportFixOn);

    // top (164) exceeds the viewport (100); height must clamp to 0, not go negative
    expect(wrapper.vm.$el.style.height).toBe('0px');

    window.innerHeight = originalInnerHeight;
    restoreVisualViewport();
  });

  it('adds and removes window viewport listeners on mount and unmount when enabled', async () => {
    const addSpy = jest.spyOn(window, 'addEventListener');
    const removeSpy = jest.spyOn(window, 'removeEventListener');

    await mountInbox({}, viewportFixOn);

    expect(addSpy).toHaveBeenCalledWith('resize', expect.any(Function));
    expect(addSpy).toHaveBeenCalledWith(
      'orientationchange',
      expect.any(Function)
    );

    wrapper.unmount();

    expect(removeSpy).toHaveBeenCalledWith('resize', expect.any(Function));
    expect(removeSpy).toHaveBeenCalledWith(
      'orientationchange',
      expect.any(Function)
    );

    addSpy.mockRestore();
    removeSpy.mockRestore();
  });

  it('leaves the height unset and skips viewport listeners when the flag is off', async () => {
    const addSpy = jest.spyOn(window, 'addEventListener');

    await mountInbox({ $isGrowthHubActive: false });

    // Position still applies, but the height fix stays dormant by default.
    expect(wrapper.vm.$el.style.top).toBe('164px');
    expect(wrapper.vm.$el.style.height).toBe('');
    expect(addSpy).not.toHaveBeenCalledWith('resize', expect.any(Function));
    expect(addSpy).not.toHaveBeenCalledWith(
      'orientationchange',
      expect.any(Function)
    );

    addSpy.mockRestore();
  });

  it('activates the height fix when the flag resolves asynchronously after mount', async () => {
    const restoreVisualViewport = setVisualViewport(undefined);
    const originalInnerHeight = window.innerHeight;
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      writable: true,
      value: 800,
    });
    const addSpy = jest.spyOn(window, 'addEventListener');

    // Mount while ConfigCat has not resolved the flag yet (still false).
    const flags = reactive({ inboxViewportHeightFixEnabled: false });
    await mountInbox(
      { $isGrowthHubActive: false },
      { getters: { featureFlags: flags } }
    );

    expect(wrapper.vm.$el.style.height).toBe('');
    expect(addSpy).not.toHaveBeenCalledWith('resize', expect.any(Function));

    // Flag flips on after the inbox has already mounted.
    flags.inboxViewportHeightFixEnabled = true;
    await nextTick();

    expect(addSpy).toHaveBeenCalledWith('resize', expect.any(Function));
    // top = 112 + 52; height = 800 - 164
    expect(wrapper.vm.$el.style.height).toBe('636px');

    addSpy.mockRestore();
    window.innerHeight = originalInnerHeight;
    restoreVisualViewport();
  });

  it('reverts the height fix and listeners when the flag is turned off', async () => {
    const restoreVisualViewport = setVisualViewport(undefined);
    const originalInnerHeight = window.innerHeight;
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      writable: true,
      value: 800,
    });
    const removeSpy = jest.spyOn(window, 'removeEventListener');

    const flags = reactive({ inboxViewportHeightFixEnabled: true });
    await mountInbox(
      { $isGrowthHubActive: false },
      { getters: { featureFlags: flags } }
    );

    expect(wrapper.vm.$el.style.height).toBe('636px');

    flags.inboxViewportHeightFixEnabled = false;
    await nextTick();

    expect(wrapper.vm.$el.style.height).toBe('');
    expect(removeSpy).toHaveBeenCalledWith('resize', expect.any(Function));
    expect(removeSpy).toHaveBeenCalledWith(
      'orientationchange',
      expect.any(Function)
    );

    removeSpy.mockRestore();
    window.innerHeight = originalInnerHeight;
    restoreVisualViewport();
  });

  it('shows SMS Keyword Replies nav for aqua-tots franchise accounts', async () => {
    await mountInbox({}, {
      state: {
        user: {
          current_account: {
            franchises: ['aqua-tots'],
          },
        },
      },
    });

    expect(wrapper.find('.sidebar').exists()).toBe(true);
    expect(wrapper.text()).toContain('SMS Inbox');
    expect(wrapper.text()).toContain('SMS Keyword Replies');
  });

  it('hides SMS Keyword Replies nav for non-aqua-tots accounts', async () => {
    await mountInbox({}, {
      state: {
        user: {
          current_account: {
            franchises: [],
          },
        },
      },
    });

    expect(wrapper.find('.sidebar').exists()).toBe(false);
    expect(wrapper.text()).not.toContain('SMS Keyword Replies');
  });

  it('switches tabs via sidebar navigation for aqua-tots accounts', async () => {
    const mockRouter = { push: jest.fn() };
    await mountInbox(
      { $router: mockRouter },
      {
        state: {
          user: {
            current_account: {
              franchises: ['aqua-tots'],
            },
          },
        },
      }
    );

    await wrapper.findAll('.sidebar .link')[1].trigger('click');

    expect(wrapper.vm.tabs.keyword_replies).toBe(true);
    expect(wrapper.vm.tabs.inbox).toBe(false);
    expect(mockRouter.push).toHaveBeenCalledWith({
      query: { tab: 'keyword_replies' },
    });
  });

  it('ignores keyword_replies tab query for non-aqua-tots accounts', async () => {
    await mountInbox(
      { $route: { path: '/inbox', query: { tab: 'keyword_replies' } } },
      {
        state: {
          user: {
            current_account: {
              franchises: [],
            },
          },
        },
      }
    );

    expect(wrapper.vm.tabs.inbox).toBe(true);
    expect(wrapper.vm.tabs.keyword_replies).toBe(false);
  });

  it('ignores unknown tab query values', async () => {
    await mountInbox(
      { $route: { path: '/inbox', query: { tab: '__proto__' } } },
      {
        state: {
          user: {
            current_account: {
              franchises: ['aqua-tots'],
            },
          },
        },
      }
    );

    expect(wrapper.vm.tabs.inbox).toBe(true);
    expect(wrapper.vm.tabs.keyword_replies).toBe(false);
  });

  describe('inbox realtime lifecycle', () => {
    it('starts the realtime client on mount when inboxRealtimeEnabled is true', async () => {
      await mountInbox({}, { featureFlags: { inboxRealtimeEnabled: true } });
      await flushPromises();

      expect(resolveAccountUuid).toHaveBeenCalled();
      expect(inboxRealtimeClient.start).toHaveBeenCalledWith(
        'test-account-uuid',
        false
      );
    });

    it('stops the realtime client on unmount when inboxRealtimeEnabled is true', async () => {
      await mountInbox({}, { featureFlags: { inboxRealtimeEnabled: true } });
      await flushPromises();

      inboxRealtimeClient.stop.mockClear();

      wrapper.unmount();

      expect(inboxRealtimeClient.stop).toHaveBeenCalled();
    });

    it('never starts the realtime client when the flag is off', async () => {
      await mountInbox({}, { featureFlags: { inboxRealtimeEnabled: false } });
      await flushPromises();

      expect(inboxRealtimeClient.start).not.toHaveBeenCalled();
      expect(resolveAccountUuid).not.toHaveBeenCalled();
    });
  });
});
