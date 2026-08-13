import * as api from '@/api';
import CustomLoginCallback from '@/components/Auth/CustomLoginCallback.vue';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';

jest.mock('@/api', () => ({
  getToken: jest.fn(),
  getAuth0Token: jest.fn(),
}));

describe('CustomLoginCallback.vue auth0 FF off', function () {
  describe('when api.getToken resolves', () => {
    let mocksOpts;
    let state;
    let code;
    let params;
    let accessToken;
    let refreshToken;

    beforeEach(() => {
      state = 'fake-state';
      code = '2813308004';
      params = new URLSearchParams({ code, state });
      window.location.href = `http://localhost:3000?${params.toString()}`;

      accessToken = 'khkrhquhfb4b92rvbfjuifiaffhjabi';
      refreshToken = 'hkpkyojnsgib40925ni2unog2jnafhafh';
      api.getToken.mockResolvedValue({
        accessToken,
        refreshToken,
      });

      mocksOpts = createDefaultMocks();
    });

    it('renders, gets a token, and redirects to the initial route', async () => {
      const wrapper = mount(CustomLoginCallback, {
        ...mocksOpts,
      });

      expect(wrapper.element.querySelector('.bb-loader')).toBeTruthy();
      expect(wrapper.element.textContent).toContain('Please Wait...');
      expect(api.getToken).toHaveBeenCalledWith(code, state);

      await flushPromises();

      expect(window.localStorage.setItem).toHaveBeenNthCalledWith(
        1,
        'is_cognito_user',
        true
      );
      expect(window.localStorage.setItem).toHaveBeenNthCalledWith(
        2,
        'access_token',
        accessToken
      );
      expect(window.localStorage.setItem).toHaveBeenNthCalledWith(
        3,
        'refresh_token',
        refreshToken
      );

      expect(window.localStorage.setItem).toHaveBeenCalledTimes(3);

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: 'Welcome back!',
      });
      expect(mocksOpts.mocks.$store.dispatch).toBeCalledWith('refreshUser');

      await flushPromises();

      expect(window.location.assign).toBeCalledWith('/dashboard');
    });

    it('renders, gets a token, and sends value to window.toCanonicalHost', async () => {
      mocksOpts.mocks.$store.getters.toCanonicalUrl = true;
      mocksOpts.mocks.$store.getters.brandHost = 'http://brand.host';
      mount(CustomLoginCallback, {
        ...mocksOpts,
      });

      await flushPromises();

      expect(window.toCanonicalHost).toBeCalledWith(
        mocksOpts.mocks.$store.getters.brandHost
      );
    });

    it('redirect to dashboard', async () => {
      mount(CustomLoginCallback, {
        ...mocksOpts,
      });

      await flushPromises();

      expect(window.location.assign).toBeCalledWith('/dashboard');
    });
  });

  describe('when api.getToken rejects', () => {
    let mocksOpts;
    let state;
    let code;
    let params;
    let message;

    beforeEach(() => {
      state = 'fake-state';
      code = '2813308004';
      params = new URLSearchParams({ code, state });
      message = 'hahahahahahaha nope';
      window.location.href = `http://localhost:3000?${params.toString()}`;

      mocksOpts = createDefaultMocks();
    });

    it('shows an error message when token exchange fails', async () => {
      const error = { message };
      api.getToken.mockRejectedValue(error);

      mount(CustomLoginCallback, {
        ...mocksOpts,
      });

      await flushPromises();

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'error',
        message: error,
        caption: 'We were unable to sign you in. Please try again',
      });
    });
  });
});

describe('CustomLoginCallback.vue auth0 FF on', function () {
  describe('when api.getAuth0Token resolves', () => {
    let mocksOpts;
    let state;
    let code;
    let params;
    let accessToken;
    let refreshToken;

    beforeEach(() => {
      jest.resetAllMocks();

      state = 'fake-state';
      code = '2815558004';
      params = new URLSearchParams({ code, state });
      window.location.href = `http://localhost:3000?${params.toString()}`;

      accessToken = 'khkrhquhfb4b92rvbfjuifiaffhjabi';
      refreshToken = 'hkpkyojnsgib40925ni2unog2jnafhafh';
      api.getAuth0Token.mockResolvedValue({
        accessToken,
        refreshToken,
      });

      mocksOpts = createDefaultMocks({
        featureFlags: {
          useAuth0Authentication: true,
        },
      });
    });

    it('renders, gets a token, and redirects to the initial route', async () => {
      const wrapper = mount(CustomLoginCallback, {
        ...mocksOpts,
      });

      expect(wrapper.element.querySelector('.bb-loader')).toBeTruthy();
      expect(wrapper.element.textContent).toContain('Please Wait...');
      expect(api.getAuth0Token).toHaveBeenCalledWith(code, state);

      await flushPromises();

      expect(window.localStorage.setItem).toHaveBeenNthCalledWith(
        1,
        'is_auth0_user',
        true
      );
      expect(window.localStorage.setItem).toHaveBeenNthCalledWith(
        2,
        'access_token',
        accessToken
      );
      expect(window.localStorage.setItem).toHaveBeenNthCalledWith(
        3,
        'refresh_token',
        refreshToken
      );

      expect(window.localStorage.setItem).toHaveBeenCalledTimes(3);

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'success',
        message: 'Welcome back!',
      });
      expect(mocksOpts.mocks.$store.dispatch).toBeCalledWith('refreshUser');

      await flushPromises();

      expect(window.location.assign).toBeCalledWith('/dashboard');
    });

    it('renders, gets a token, and sends value to window.toCanonicalHost', async () => {
      mocksOpts.mocks.$store.getters.toCanonicalUrl = true;
      mocksOpts.mocks.$store.getters.brandHost = 'http://brand.host';
      mount(CustomLoginCallback, {
        ...mocksOpts,
      });

      await flushPromises();

      expect(window.toCanonicalHost).toBeCalledWith(
        mocksOpts.mocks.$store.getters.brandHost
      );
    });

    it('redirect to dashboard', async () => {
      mount(CustomLoginCallback, {
        ...mocksOpts,
      });

      await flushPromises();

      expect(window.location.assign).toBeCalledWith('/dashboard');
    });
  });

  describe('when api.getAuth0Token rejects', () => {
    let mocksOpts;
    let state;
    let code;
    let params;
    let message;

    beforeEach(() => {
      state = 'fake-state';
      code = '2815558004';
      params = new URLSearchParams({ code, state });
      message = 'hehe not today';
      window.location.href = `http://localhost:3000?${params.toString()}`;

      mocksOpts = createDefaultMocks({
        featureFlags: {
          useAuth0Authentication: true,
        },
      });
    });

    it('shows an error message when token exchange fails', async () => {
      const error = { message };
      api.getAuth0Token.mockRejectedValue(error);

      mount(CustomLoginCallback, {
        ...mocksOpts,
      });

      await flushPromises();

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'error',
        message: error,
        caption: 'We were unable to sign you in. Please try again',
      });
    });
  });
});
