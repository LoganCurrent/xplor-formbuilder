import { mount } from '@vue/test-utils';
import Member from '@/components/Account/Member.vue';
import authAxios from '@/api/AuthAxios';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));
jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

describe('Account/Member.vue', () => {
  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('loads account user permissions when opened for a team member', async () => {
    setupIntegrationsAuthAxiosGet({
      'account-user/42': {
        account_user: {
          id: 42,
          permission: 'manager',
          first_name: 'Jane',
          last_name: 'Doe',
        },
      },
    });

    const wrapper = mount(Member, {
      ...createDefaultMocks(),
      propsData: { accountUserId: 42 },
    });

    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith('account-user/42');
    expect(wrapper.vm.account_user).toEqual({
      id: 42,
      permission: 'manager',
      first_name: 'Jane',
      last_name: 'Doe',
    });
    expect(wrapper.text()).toContain('Manager');
  });
});
