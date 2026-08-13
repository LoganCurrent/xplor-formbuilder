import { mount } from '@vue/test-utils';
import ConfirmEmail from '@/components/Auth/ConfirmEmail.vue';
import axios from 'axios';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';

jest.mock('axios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('ConfirmEmail.vue', () => {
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

  it('confirms email via axios on mount', async () => {
    const mocksOpts = createDefaultMocks();
    mocksOpts.mocks.$store.dispatch = jest.fn().mockResolvedValue({});

    mount(ConfirmEmail, {
      ...mocksOpts,
      propsData: { uuid: 'confirm-uuid-123' },
    });

    await flushPromises();

    expect(axios.post).toHaveBeenCalledWith(
      expect.stringContaining('users/confirm/email/'),
      { uuid: 'confirm-uuid-123' }
    );
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message:
        'Your email is now confirmed! Please check your email for your credentials.',
    });
    expect(mocksOpts.mocks.$router.push).toHaveBeenCalledWith('/login');
  });
});
