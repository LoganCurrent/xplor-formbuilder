import { mount } from '@vue/test-utils';
import ConfirmNeeded from '@/components/Auth/ConfirmNeeded.vue';
import authAxios from '@/api/AuthAxios';
import store from '@/store';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));
jest.mock('@/store', () => ({
  dispatch: jest.fn(),
  state: {
    user: {
      id: 99,
      email: 'user@domain.com',
    },
  },
}));
jest.mock('configcat-js', () => ({
  getClient: jest.fn(),
  PollingMode: {},
}));

describe('ConfirmNeeded.vue', () => {
  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('renders component that notifies user to verify their email', async () => {
    setupIntegrationsAuthAxiosPost({
      'account-user/resend': {},
    });

    const mocksOpts = createDefaultMocks({
      state: { user: { email: 'user@domain.com' } },
      getters: {
        toCanonicalUrl: undefined,
        brandHost: undefined,
        brandLogo: null,
        brandName: 'test',
      },
    });
    mocksOpts.mocks.$store.dispatch.mockResolvedValue();

    const wrapper = mount(ConfirmNeeded, {
      ...mocksOpts,
    });

    wrapper.vm.$confirm = jest.fn().mockResolvedValue(true);
    await wrapper.find('xpl-button').trigger('click');
    expect(authAxios.post).toHaveBeenCalledWith('account-user/resend', {
      user_id: store.state.user.id,
    });
  });
});
