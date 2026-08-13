import Navbar from '@/components/Navbar';
import authAxios from '@/api/AuthAxios';
import { mount, RouterLinkStub } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import { createAuthAxiosResponse } from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('pkce-challenge', () => ({
  __esModule: true,
  default: jest.fn(),
}));
jest.mock('configcat-js', () => ({
  getClient: jest.fn(),
  PollingMode: {},
}));

jest.mock('es-cookie');

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('Navbar.vue', () => {
  let mocksOpts;

  beforeEach(() => {
    mocksOpts = createDefaultMocks({}, {}, []);
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  describe('when api.logout returns a 200', () => {
    beforeEach(() => {
      jest
        .mocked(authAxios.post)
        .mockResolvedValue(createAuthAxiosResponse({ data: {} }));
    });
    test('logout link should log users out through legacy path', async () => {
      const wrapper = mount(Navbar, {
        stubs: { RouterLink: RouterLinkStub },
        ...mocksOpts,
      });

      expect(wrapper.find('[data-test-avatar-btn]').text()).toContain('TJ');

      await wrapper.find('[data-test-signout-btn]').trigger('click');

      await flushPromises();

      expect(authAxios.post).toHaveBeenCalledWith('auth/logout');
      expect(window.localStorage.removeItem).toHaveBeenNthCalledWith(
        1,
        'access_token'
      );
      expect(window.localStorage.removeItem).toHaveBeenNthCalledWith(
        2,
        'refresh_token'
      );
      expect(window.localStorage.removeItem).toHaveBeenNthCalledWith(3, 'user');
      expect(window.localStorage.removeItem).toHaveBeenCalledTimes(3);
      expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith('logout');
      expect(window.location.assign).toHaveBeenCalledWith('/login');
    });

    test('logout link should log users out through cognito path', async () => {
      window.localStorage.getItem.mockReturnValueOnce(true);

      process.env.VUE_APP_AUTH_AUTHORIZE_URL = 'https://auth.amazoncognito.com';
      process.env.VUE_APP_AUTH_CLIENT_ID = 'clientId';

      const wrapper = mount(Navbar, {
        stubs: { RouterLink: RouterLinkStub },
        ...mocksOpts,
      });

      expect(wrapper.find('[data-test-avatar-btn]').text()).toContain('TJ');

      await wrapper.find('[data-test-signout-btn]').trigger('click');

      await nextTick();

      expect(window.localStorage.removeItem).toHaveBeenNthCalledWith(
        1,
        'access_token'
      );
      expect(window.localStorage.removeItem).toHaveBeenNthCalledWith(
        2,
        'refresh_token'
      );
      expect(window.localStorage.removeItem).toHaveBeenNthCalledWith(3, 'user');
      expect(window.localStorage.removeItem).toHaveBeenNthCalledWith(
        4,
        'is_cognito_user'
      );
      expect(window.localStorage.removeItem).toHaveBeenCalledTimes(4);
      expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith('logout');

      const queryParams = new URLSearchParams({
        client_id: process.env.VUE_APP_AUTH_CLIENT_ID,
        logout_uri: `${window.location.origin}/logout`,
      });

      expect(window.location.assign).toHaveBeenCalledWith(
        `${process.env.VUE_APP_AUTH_AUTHORIZE_URL}/logout?${queryParams.toString()}`
      );
    });

    test('logout link should log users out through auth0 path', async () => {
      window.localStorage.getItem.mockReturnValueOnce(false); // get is_cognito_user
      window.localStorage.getItem.mockReturnValueOnce(true); // get is_auth0_user

      process.env.VUE_APP_AUTH0_AUTHORIZE_URL = 'https://auth.auth0.com';
      process.env.VUE_APP_AUTH0_CLIENT_ID = 'clientId';

      const wrapper = mount(Navbar, {
        stubs: { RouterLink: RouterLinkStub },
        ...mocksOpts,
      });

      expect(wrapper.find('[data-test-avatar-btn]').text()).toContain('TJ');

      await wrapper.find('[data-test-signout-btn]').trigger('click');

      await nextTick();

      expect(window.localStorage.removeItem).toHaveBeenNthCalledWith(
        1,
        'access_token'
      );
      expect(window.localStorage.removeItem).toHaveBeenNthCalledWith(
        2,
        'refresh_token'
      );
      expect(window.localStorage.removeItem).toHaveBeenNthCalledWith(3, 'user');
      expect(window.localStorage.removeItem).toHaveBeenNthCalledWith(
        4,
        'is_auth0_user'
      );
      expect(window.localStorage.removeItem).toHaveBeenCalledTimes(4);
      expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith('logout');

      const queryParams = new URLSearchParams({
        client_id: process.env.VUE_APP_AUTH0_CLIENT_ID,
        logout_uri: `${window.location.origin}/logout`,
      });

      expect(window.location.assign).toHaveBeenCalledWith(
        `${process.env.VUE_APP_AUTH0_AUTHORIZE_URL}/logout?${queryParams.toString()}`
      );
    });
  });

  describe('when api.logout returns an error', () => {
    beforeEach(() => {
      jest.mocked(authAxios.post).mockRejectedValue(new Error('Logout failed'));
    });

    test('logout link should log users out through legacy path', async () => {
      const wrapper = mount(Navbar, {
        stubs: { RouterLink: RouterLinkStub },
        ...mocksOpts,
      });

      await wrapper.find('[data-test-signout-btn]').trigger('click');

      await nextTick();

      expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
        type: 'error',
        message: 'We were unable to sign you out. Please try again',
      });
    });
  });

  it('render sales component', () => {
    const wrapper = mount(Navbar, {
      stubs: { RouterLink: RouterLinkStub },
      ...mocksOpts,
    });

    expect(wrapper.text()).toContain('Sales & Follow-Up Management');
  });
});
