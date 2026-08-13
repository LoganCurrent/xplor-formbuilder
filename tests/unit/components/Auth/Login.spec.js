import Login from '@/components/Auth/Login';
import axios from 'axios';
import flushPromises from 'flush-promises';
import { mount, RouterLinkStub } from '@vue/test-utils';
import { createDefaultMocks } from 'tests/test-helpers';

jest.mock('axios');
jest.mock('@/api', () => jest.requireActual('@/api'));

const OAUTH_TOKEN_URL = 'https://api.example.com/oauth/token';

describe('Login.vue', () => {
  beforeEach(() => {
    process.env.VUE_APP_API_URL = 'https://api.example.com/api/';
    process.env.VUE_APP_PASSWORD_CLIENT_ID = 'password-client-id';
    process.env.VUE_APP_PASSWORD_CLIENT_SECRET = 'password-client-secret';
    axios.post.mockResolvedValue({
      data: {
        access_token: 'access-token-123',
        refresh_token: 'refresh-token-456',
      },
    });
  });

  afterEach(() => {
    axios.post.mockReset();
  });

  it('should render correct contents', () => {
    const wrapper = mount(Login, {
      global: {
        stubs: {
          RouterLink: RouterLinkStub,
        },
      },
    });

    expect(wrapper.find('.xpl-button').text()).toBe('Sign In');
  });

  it('signs in via axios when Sign In is submitted', async () => {
    const mocksOpts = createDefaultMocks();
    mocksOpts.mocks.$store.dispatch = jest.fn().mockResolvedValue({});

    const wrapper = mount(Login, {
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        stubs: {
          ...mocksOpts.global.stubs,
          RouterLink: RouterLinkStub,
        },
      },
    });

    await wrapper.setData({
      credentials: {
        email: 'user@test.com',
        password: 'secret123',
      },
    });
    await wrapper.find('form').trigger('submit');
    await flushPromises();

    expect(axios.post).toHaveBeenCalledWith(
      OAUTH_TOKEN_URL,
      expect.any(FormData)
    );
    const formData = axios.post.mock.calls[0][1];
    expect(formData.get('grant_type')).toBe('password');
    expect(formData.get('client_id')).toBe('password-client-id');
    expect(formData.get('username')).toBe('user@test.com');
    expect(formData.get('password')).toBe('secret123');
    expect(window.localStorage.setItem).toHaveBeenCalledWith(
      'access_token',
      'access-token-123'
    );
    expect(window.localStorage.setItem).toHaveBeenCalledWith(
      'refresh_token',
      'refresh-token-456'
    );
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Welcome back!',
    });
    expect(mocksOpts.mocks.$store.dispatch).toHaveBeenCalledWith('refreshUser');
  });
});
