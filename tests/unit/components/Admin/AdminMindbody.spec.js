import { mount } from '@vue/test-utils';
import AdminMindbody from '@/components/Settings/AdminMindbody';
import authAxios from '@/api/AuthAxios';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';
import flushPromises from 'flush-promises';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('AdminMindbody.vue', () => {
  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
    jest.restoreAllMocks();
  });

  it('Renders properly ', async () => {
    setupIntegrationsAuthAxiosGet({
      'accounts/integrations': { integrations: [{ vendor: 'mindbody' }] },
    });

    const wrapper = mount(AdminMindbody, {
      ...createDefaultMocks({ getters: { activeVendor: 'marianatek' } }),
      propsData: {
        activation: null,
        loading: false,
        dloading: false,
      },
    });
    await flushPromises();

    expect(
      wrapper.find('[data-test-mindbody-deintegrate-button]').exists()
    ).toBe(true);
  });

  it('deactivates mindbody integration via authAxios', async () => {
    setupIntegrationsAuthAxiosGet({
      'accounts/integrations': { integrations: [{ vendor: 'mindbody' }] },
    });
    setupIntegrationsAuthAxiosPost({
      '/accounts/mindbody/deintegrate/1234': { message: 'Deintegrated' },
    });

    jest.spyOn(window, 'confirm').mockReturnValue(true);

    const mocksOpts = createDefaultMocks({
      getters: { activeVendor: 'marianatek' },
    });
    const wrapper = mount(AdminMindbody, {
      ...mocksOpts,
      propsData: {
        activation: null,
        loading: false,
        dloading: false,
      },
    });

    await flushPromises();
    await wrapper.vm.deactivateMBO();
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith(
      '/accounts/mindbody/deintegrate/1234'
    );
  });

  it('fetches activation code when Generate is clicked', async () => {
    setupIntegrationsAuthAxiosGet({
      'accounts/integrations': { integrations: [{ vendor: 'mindbody' }] },
      'accounts/mindbody/activation-code': {
        activation: {
          url: 'https://mindbody.example/activate',
          code: 'ABC-123',
        },
      },
    });

    const mocksOpts = createDefaultMocks({
      getters: { activeVendor: 'marianatek' },
    });
    const wrapper = mount(AdminMindbody, {
      ...mocksOpts,
      propsData: {
        activation: null,
        loading: false,
        dloading: false,
      },
    });

    await flushPromises();
    await wrapper.findComponent({ name: 'ApolloButton' }).trigger('click');
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith(
      'accounts/mindbody/activation-code'
    );
    expect(wrapper.vm.activation).toEqual({
      url: 'https://mindbody.example/activate',
      code: 'ABC-123',
    });
    expect(wrapper.text()).toContain('https://mindbody.example/activate');
    expect(wrapper.text()).toContain('ABC-123');
  });
});
