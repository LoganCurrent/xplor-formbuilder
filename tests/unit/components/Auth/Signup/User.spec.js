import { mount } from '@vue/test-utils';
import User from '@/components/Auth/Signup/User.vue';
import axios from 'axios';
import EventBus from '@/event-bus';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';

jest.mock('axios');
jest.mock('@/api', () => jest.requireActual('@/api'));
jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

const validUser = {
  first_name: 'Jane',
  last_name: 'Doe',
  email: 'jane@test.com',
  password: 'Password1!',
  password_confirmation: 'Password1!',
};

describe('Signup/User.vue', () => {
  beforeEach(() => {
    axios.post.mockResolvedValue({
      data: {
        user: { id: 42, email: 'jane@test.com' },
        tokens: {
          access_token: 'signup-access-token',
          refresh_token: 'signup-refresh-token',
        },
      },
    });
  });

  afterEach(() => {
    axios.post.mockReset();
  });

  it('registers a user via axios when Continue is clicked', async () => {
    const mocksOpts = createDefaultMocks();
    const wrapper = mount(User, {
      ...mocksOpts,
      propsData: { pikeToken: null },
    });

    await wrapper.setData({ user: validUser });
    await wrapper.findComponent({ name: 'ApolloButton' }).trigger('click');
    await flushPromises();

    expect(axios.post).toHaveBeenCalledWith(
      expect.stringContaining('auth/register'),
      validUser
    );
    expect(EventBus.$emit).toHaveBeenCalledWith(
      'signup.user.done',
      { id: 42, email: 'jane@test.com' },
      {
        access_token: 'signup-access-token',
        refresh_token: 'signup-refresh-token',
      }
    );
  });
});
