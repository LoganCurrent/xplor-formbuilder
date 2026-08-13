import { mount } from '@vue/test-utils';
import ConfirmInvitation from '@/components/Auth/ConfirmInvitation.vue';
import axios from 'axios';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';

jest.mock('axios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('ConfirmInvitation.vue', () => {
  beforeEach(() => {
    axios.post.mockResolvedValue({
      data: {
        data: { confirmed: true },
      },
    });
  });

  afterEach(() => {
    axios.post.mockReset();
  });

  it('confirms invitation via axios when Confirm is clicked', async () => {
    const mocksOpts = createDefaultMocks();
    const wrapper = mount(ConfirmInvitation, {
      ...mocksOpts,
      propsData: { uuid: 'invite-uuid-456' },
    });

    await wrapper.setData({
      password: 'Password1!',
      confirm_password: 'Password1!',
      agree_terms: true,
    });

    await wrapper.findComponent({ name: 'ApolloButton' }).trigger('click');
    await flushPromises();

    expect(axios.post).toHaveBeenCalledWith(
      expect.stringContaining('users/confirm/invitation/'),
      {
        uuid: 'invite-uuid-456',
        password: 'Password1!',
      }
    );
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'You are now confirmed!',
    });
    expect(mocksOpts.mocks.$router.push).toHaveBeenCalledWith('/login');
  });
});
