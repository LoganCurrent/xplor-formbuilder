import { mount } from '@vue/test-utils';
import ConnectMindbody from '@/components/Settings/ConnectMindbody.vue';
import authAxios from '@/api/AuthAxios';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));
jest.mock('@/event-bus', () => ({
  $emit: jest.fn(),
}));

describe('ConnectMindbody.vue', () => {
  beforeEach(() => {
    window.open = jest.fn(() => ({
      document: { body: { append: jest.fn() } },
      location: '',
      focus: jest.fn(),
    }));
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('activates Mindbody site when Launch MINDBODY is clicked', async () => {
    setupIntegrationsAuthAxiosPost({
      'accounts/mindbody/activate-site': {
        url: 'https://mindbody.example/activate',
      },
    });

    const wrapper = mount(ConnectMindbody, {
      ...createDefaultMocks(),
    });

    await wrapper.setData({ site_id: 12345, owner: true });

    await wrapper
      .findAll('button')
      .filter((btn) => btn.text().includes('Next'))
      .at(0)
      .trigger('click');
    await flushPromises();

    const launchButton = wrapper
      .findAll('button')
      .filter((btn) => btn.text().includes('Launch MINDBODY'))
      .at(0);
    await launchButton.trigger('click');
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith(
      'accounts/mindbody/activate-site',
      { site_id: 12345 }
    );
    expect(wrapper.vm.steps.three).toBe(true);
    expect(window.open).toHaveBeenCalled();
  });

  it('checks Mindbody connection when Check Connection is clicked', async () => {
    setupIntegrationsAuthAxiosPost({
      'accounts/mindbody/check': { message: 'Connection active' },
    });

    const wrapper = mount(ConnectMindbody, {
      ...createDefaultMocks(),
    });

    await wrapper.setData({
      site_id: 12345,
      owner: true,
      steps: { one: true, two: true, three: true },
    });

    const checkButton = wrapper
      .findAll('button')
      .filter((btn) => btn.text().includes('Check Connection'))
      .at(0);
    await checkButton.trigger('click');
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('accounts/mindbody/check');
    expect(wrapper.vm.connection_success).toBe(true);
  });
});
