import authAxios from '@/api/AuthAxios';
import Funnels from '@/components/Contacts/Funnels.vue';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

const mockFunnelsResponse = {
  funnels: [
    {
      id: 1,
      uuid: 'funnel-uuid-1',
      name: 'Sales Funnel',
      updated_at: '2024-01-01 10:00:00',
    },
    {
      id: 2,
      uuid: 'funnel-uuid-2',
      name: 'Marketing Funnel',
      updated_at: '2024-01-02 11:00:00',
    },
  ],
};

describe('Funnels.vue - funnels.api integration', () => {
  let mocksOpts;
  let mockRouter;

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();

    setupIntegrationsAuthAxiosGet({
      funnels: mockFunnelsResponse,
    });

    mockRouter = {
      push: jest.fn(),
    };

    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('loads funnels via getFunnels on mount', async () => {
    const wrapper = mount(Funnels, {
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        mocks: {
          ...mocksOpts.global.mocks,
          $router: mockRouter,
        },
        stubs: {
          ApolloIcon: true,
          CreateFunnelModal: true,
        },
      },
    });

    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith('funnels');
    expect(wrapper.vm.funnels).toHaveLength(2);
    expect(wrapper.vm.funnels[0].name).toBe('Sales Funnel');
    wrapper.unmount();
  });

  it('returns funnels array from getFunnels', async () => {
    const wrapper = mount(Funnels, {
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        mocks: {
          ...mocksOpts.global.mocks,
          $router: mockRouter,
        },
        stubs: {
          ApolloIcon: true,
          CreateFunnelModal: true,
        },
      },
    });

    await flushPromises();

    expect(wrapper.vm.funnels[0]).toEqual(mockFunnelsResponse.funnels[0]);
    expect(wrapper.vm.funnels[0].uuid).toBe('funnel-uuid-1');
    expect(wrapper.vm.funnels[0].updated_at).toBe('2024-01-01 10:00:00');
    wrapper.unmount();
  });

  it('filters funnels by search query', async () => {
    const wrapper = mount(Funnels, {
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        mocks: {
          ...mocksOpts.global.mocks,
          $router: mockRouter,
        },
        stubs: {
          ApolloIcon: true,
          CreateFunnelModal: true,
        },
      },
    });

    await flushPromises();

    wrapper.vm.query = 'marketing';
    await wrapper.vm.$nextTick();

    expect(wrapper.vm.filteredFunnels).toHaveLength(1);
    expect(wrapper.vm.filteredFunnels[0].name).toBe('Marketing Funnel');
    wrapper.unmount();
  });
});
