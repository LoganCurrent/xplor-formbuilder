import { mount } from '@vue/test-utils';
import TwilioCompliance from '@/components/Settings/TwilioCompliance';
import authAxios from '@/api/AuthAxios';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

const XTC_BRIDGE_URL = 'https://compliance.example.com/xtc';

describe('TwilioCompliance.vue', function () {
  let mocksOpts;

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'bridge/xtc-link': { url: XTC_BRIDGE_URL },
    });
    mocksOpts = createDefaultMocks();
  });

  it('Renders properly with iframe', async () => {
    const wrapper = mount(TwilioCompliance, {
      ...mocksOpts,
      propsData: {
        loaded: false,
        loading: false,
        iframe: {
          src: '',
        },
      },
    });
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith('bridge/xtc-link');
    expect(wrapper.vm.iframe.src).toBe(XTC_BRIDGE_URL);
    expect(wrapper.find('.resp-container').exists()).toBe(true);
    expect(wrapper.find('.resp-iframe').exists()).toBe(true);
  });

  it('retries fetch via authAxios when Retry is clicked after an error', async () => {
    jest
      .mocked(authAxios.get)
      .mockRejectedValueOnce(new Error('Bridge unavailable'))
      .mockResolvedValueOnce({
        data: { url: XTC_BRIDGE_URL },
        status: 200,
        statusText: 'OK',
        headers: {},
        config: {},
      });

    const wrapper = mount(TwilioCompliance, { ...mocksOpts });
    await flushPromises();

    expect(wrapper.vm.loadError).toBe(true);
    expect(authAxios.get).toHaveBeenCalledTimes(1);

    await wrapper.findComponent({ name: 'ApolloButton' }).trigger('click');
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledTimes(2);
    expect(authAxios.get).toHaveBeenLastCalledWith('bridge/xtc-link');
    expect(wrapper.vm.loadError).toBe(false);
    expect(wrapper.vm.iframe.src).toBe(XTC_BRIDGE_URL);
  });
});
