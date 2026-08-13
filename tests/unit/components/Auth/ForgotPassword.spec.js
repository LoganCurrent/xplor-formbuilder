import { mount } from '@vue/test-utils';
import ForgotPassword from '@/components/Auth/ForgotPassword.vue';
import axios from 'axios';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';

jest.mock('axios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('ForgotPassword.vue', () => {
  beforeEach(() => {
    axios.post.mockResolvedValue({
      data: { message: 'Reset email sent' },
    });
  });

  afterEach(() => {
    axios.post.mockReset();
  });

  it('requests a reset link via axios when Send Reset Email is clicked', async () => {
    const mocksOpts = createDefaultMocks();
    const wrapper = mount(ForgotPassword, {
      ...mocksOpts,
      stubs: { RouterLink: true },
    });

    await wrapper.setData({ email: 'user@test.com' });
    await wrapper.find('button').trigger('click');
    await flushPromises();

    expect(axios.post).toHaveBeenCalledWith(
      expect.stringContaining('auth/reset/'),
      { email: 'user@test.com' }
    );
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Reset email sent',
    });
    expect(wrapper.vm.email).toBe('');
  });
});
