import * as api from '@/api';
import BridgeCallback from '@/components/Auth/BridgeCallback.vue';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';

jest.mock('@/api', () => ({ bridgeHandshake: jest.fn() }));

const ORIGIN = 'http://localhost:3000';
const TOKEN = 'xas.jwt.token';

function setUrl({ token = TOKEN, redirectTo } = {}) {
  const params = new URLSearchParams();
  if (token) params.set('token', token);
  if (redirectTo !== undefined) params.set('redirectTo', redirectTo);
  window.location.origin = ORIGIN;
  window.location.href = `${ORIGIN}/bridge-callback?${params}`;
}

function mountCb(flags = { bridgeSignInHandoff: true }, dispatchImpl) {
  const mocksOpts = createDefaultMocks({ featureFlags: flags });
  const store = mocksOpts.mocks.$store;
  store.commit = jest.fn();
  if (dispatchImpl) {
    store.dispatch.mockImplementation((action, ...args) =>
      dispatchImpl(store, action, ...args)
    );
  }
  return {
    wrapper: mount(BridgeCallback, { ...mocksOpts }),
    store,
  };
}

function expectNoAccessToken() {
  expect(window.localStorage.setItem).not.toHaveBeenCalledWith(
    'access_token',
    expect.anything()
  );
}

describe('BridgeCallback.vue', () => {
  let replaceStateSpy;

  beforeEach(() => {
    jest.clearAllMocks();
    replaceStateSpy = jest
      .spyOn(window.history, 'replaceState')
      .mockImplementation(() => {});
  });

  afterEach(() => replaceStateSpy.mockRestore());

  describe('success path', () => {
    const accessToken = 'passport-access-token';

    it('shows placeholder, stores session, clears OAuth residue, and redirects', async () => {
      setUrl({ redirectTo: '/settings/company_profile' });
      window.localStorage.setItem('refresh_token', 'stale');
      window.localStorage.setItem('is_cognito_user', 'true');
      window.localStorage.setItem('is_auth0_user', 'true');
      window.localStorage.setItem.mockClear();
      window.localStorage.removeItem.mockClear();

      let resolveHandshake;
      api.bridgeHandshake.mockReturnValue(
        new Promise((resolve) => {
          resolveHandshake = resolve;
        })
      );
      const { wrapper, store } = mountCb();
      await flushPromises();

      expect(wrapper.element.querySelector('.bb-loader')).toBeTruthy();
      expect(wrapper.text()).toContain('Please Wait...');
      expect(api.bridgeHandshake).toHaveBeenCalledWith(TOKEN);
      expect(replaceStateSpy.mock.calls[0][2]).not.toContain('token=');

      resolveHandshake({ access_token: accessToken });
      await flushPromises();

      expect(window.localStorage.setItem).toHaveBeenCalledWith(
        'access_token',
        accessToken
      );
      expect(window.localStorage.setItem).not.toHaveBeenCalledWith(
        'refresh_token',
        expect.anything()
      );
      for (const key of ['refresh_token', 'is_cognito_user', 'is_auth0_user']) {
        expect(window.localStorage.removeItem).toHaveBeenCalledWith(key);
      }
      expect(store.dispatch).toHaveBeenCalledWith('refreshUser');
      expect(window.location.assign).toHaveBeenCalledWith(
        '/settings/company_profile'
      );
    });
  });

  describe('open-redirect protection', () => {
    beforeEach(() => {
      api.bridgeHandshake.mockResolvedValue({ access_token: 'tok' });
    });

    it.each([
      ['https://evil.example/x', '/dashboard'],
      ['//evil.example/x', '/dashboard'],
      ['/\\evil.example', '/dashboard'],
      ['http://evil.example', '/dashboard'],
      ['', '/dashboard'],
      ['/inbox', '/inbox'],
      ['/settings/company_profile', '/settings/company_profile'],
      ['/42/dashboard', '/42/dashboard'],
      ['/42/inbox?tab=unread', '/42/inbox?tab=unread'],
    ])('redirectTo %p → %p', async (redirectTo, expected) => {
      setUrl({ redirectTo });
      mountCb();
      await flushPromises();
      expect(window.location.assign).toHaveBeenCalledWith(expected);
    });
  });

  describe('error path', () => {
    it('shows retry on failure and succeeds on retry', async () => {
      setUrl({ redirectTo: '/dashboard' });
      api.bridgeHandshake
        .mockRejectedValueOnce({ response: { status: 503 } })
        .mockResolvedValueOnce({ access_token: 'tok' });

      const { wrapper } = mountCb();
      await flushPromises();

      expect(wrapper.text()).toContain("We couldn't finish signing you in.");
      expect(wrapper.find('.bridge-callback__retry').exists()).toBe(true);
      expect(wrapper.vm.token).toBe(TOKEN);
      expectNoAccessToken();
      expect(window.location.assign).not.toHaveBeenCalled();

      await wrapper.find('.bridge-callback__retry').trigger('click');
      await flushPromises();

      expect(api.bridgeHandshake).toHaveBeenCalledTimes(2);
      expect(window.localStorage.setItem).toHaveBeenCalledWith(
        'access_token',
        'tok'
      );
      expect(window.location.assign).toHaveBeenCalledWith('/dashboard');
    });

    it('rolls back session and hides retry when refreshUser fails', async () => {
      setUrl({ redirectTo: '/dashboard' });
      api.bridgeHandshake.mockResolvedValue({ access_token: 'passport-tok' });
      const { wrapper, store } = mountCb(
        { bridgeSignInHandoff: true },
        async (_store, action) => {
          if (action === 'refreshUser') throw new Error('fail');
        }
      );
      await flushPromises();

      expect(window.localStorage.removeItem).toHaveBeenCalledWith('access_token');
      expect(store.commit).toHaveBeenCalledWith('LOGOUT');
      expect(wrapper.vm.token).toBeNull();
      expect(wrapper.find('.bridge-callback__retry').exists()).toBe(false);
      expect(window.location.assign).not.toHaveBeenCalled();
    });

    it('fails closed when token is missing', async () => {
      setUrl({ token: null, redirectTo: '/dashboard' });
      api.bridgeHandshake.mockResolvedValue({ access_token: 'tok' });
      const { wrapper } = mountCb();
      await flushPromises();

      expect(api.bridgeHandshake).not.toHaveBeenCalled();
      expect(wrapper.find('.bridge-callback__retry').exists()).toBe(false);
      expect(wrapper.vm.token).toBeNull();
      expectNoAccessToken();
    });

    it('does not handshake when invoked without a token', async () => {
      setUrl({ redirectTo: '/dashboard' });
      api.bridgeHandshake.mockRejectedValue({ response: { status: 503 } });
      const { wrapper } = mountCb();
      await flushPromises();
      api.bridgeHandshake.mockClear();

      Object.assign(wrapper.vm, {
        token: null,
        handoffDenied: false,
        error: false,
      });
      await wrapper.vm.handshake();
      await flushPromises();

      expect(api.bridgeHandshake).not.toHaveBeenCalled();
      expect(wrapper.find('.bridge-callback__retry').exists()).toBe(false);
    });
  });

  describe('flag gating', () => {
    it('is inert when flag is off, including direct handshake', async () => {
      setUrl({ redirectTo: '/dashboard' });
      api.bridgeHandshake.mockResolvedValue({ access_token: 'tok' });
      const { wrapper } = mountCb({ bridgeSignInHandoff: false });
      await wrapper.vm.$nextTick();

      expect(replaceStateSpy).toHaveBeenCalledTimes(1);
      expect(api.bridgeHandshake).not.toHaveBeenCalled();
      expect(wrapper.find('.bridge-callback__retry').exists()).toBe(false);
      expect(wrapper.vm.token).toBeNull();

      wrapper.vm.token = TOKEN;
      await wrapper.vm.handshake();
      await flushPromises();

      expect(api.bridgeHandshake).not.toHaveBeenCalled();
      expectNoAccessToken();
      expect(wrapper.vm.token).toBeNull();
    });

    it.each([
      [true, true],
      [false, false],
    ])(
      'waits for ConfigCat when unresolved; proceeds only when flag becomes %p',
      async (resolvedFlag, shouldHandshake) => {
        setUrl({ redirectTo: '/dashboard' });
        api.bridgeHandshake.mockResolvedValue({ access_token: 'tok' });
        const mounted = mountCb(
          { bridgeSignInHandoff: null },
          async (store, action) => {
            if (action === 'getConfigCat') {
              store.getters.featureFlags.bridgeSignInHandoff = resolvedFlag;
              store.state.featureFlags.bridgeSignInHandoff = resolvedFlag;
            }
          }
        );
        await flushPromises();

        expect(mounted.store.dispatch).toHaveBeenCalledWith('getConfigCat');
        if (shouldHandshake) {
          expect(api.bridgeHandshake).toHaveBeenCalledWith(TOKEN);
          expect(window.location.assign).toHaveBeenCalledWith('/dashboard');
        } else {
          expect(api.bridgeHandshake).not.toHaveBeenCalled();
          expect(mounted.wrapper.vm.token).toBeNull();
          expect(
            mounted.wrapper.find('.bridge-callback__retry').exists()
          ).toBe(false);
        }
      }
    );

    it('keeps token and shows retry when ConfigCat fails while unresolved', async () => {
      setUrl({ redirectTo: '/dashboard' });
      const { wrapper } = mountCb(
        { bridgeSignInHandoff: null },
        async (_store, action) => {
          if (action === 'getConfigCat') throw new Error('unavailable');
        }
      );
      await flushPromises();

      expect(api.bridgeHandshake).not.toHaveBeenCalled();
      expect(wrapper.vm.token).toBe(TOKEN);
      expect(wrapper.find('.bridge-callback__retry').exists()).toBe(true);
    });
  });
});
