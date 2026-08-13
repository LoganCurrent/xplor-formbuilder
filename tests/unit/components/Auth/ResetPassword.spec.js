import { mount } from '@vue/test-utils';
import ResetPassword from '@/components/Auth/ResetPassword.vue';
import axios from 'axios';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';

jest.mock('axios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('ResetPassword.vue', () => {
  beforeEach(() => {
    axios.post.mockResolvedValue({
      data: { message: 'Password updated' },
    });
  });

  afterEach(() => {
    axios.post.mockReset();
  });

  it('resets password via axios when Change Password is clicked', async () => {
    const mocksOpts = createDefaultMocks();
    const wrapper = mount(ResetPassword, {
      ...mocksOpts,
      propsData: { token: 'reset-token-789' },
      stubs: { RouterLink: true },
    });

    await wrapper.setData({
      password: 'newpassword',
      confirm_password: 'newpassword',
      agree: true,
    });

    await wrapper.find('button').trigger('click');
    await flushPromises();

    expect(axios.post).toHaveBeenCalledWith(
      expect.stringContaining('auth/password/reset/'),
      {
        token: 'reset-token-789',
        password: 'newpassword',
      }
    );
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Password updated',
    });
    expect(mocksOpts.mocks.$router.push).toHaveBeenCalledWith('/login');
  });
});
