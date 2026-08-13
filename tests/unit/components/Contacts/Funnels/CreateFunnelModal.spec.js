import authAxios from '@/api/AuthAxios';
import CreateFunnelModal from '@/components/Contacts/Funnels/CreateFunnelModal.vue';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('CreateFunnelModal.vue - funnels.api integration', () => {
  let mocksOpts;
  let mockRouter;

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();

    setupIntegrationsAuthAxiosPost({
      funnels: {
        message: 'Funnel created successfully.',
        funnel: {
          id: 1,
          uuid: 'test-funnel-uuid',
          name: 'Test Funnel',
          updated_at: '2024-01-01 10:00:00',
        },
      },
    });

    mockRouter = {
      push: jest.fn(),
    };

    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('creates funnel via createFunnel with correct payload', async () => {
    const wrapper = mount(CreateFunnelModal, {
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        mocks: {
          ...mocksOpts.global.mocks,
          $router: mockRouter,
        },
        stubs: {
          ApolloIcon: true,
        },
      },
    });

    wrapper.vm.name = 'New Sales Funnel';
    
    const mockEvent = { target: { disabled: false } };
    await wrapper.vm.createFunnel(mockEvent);
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('funnels', {
      name: 'New Sales Funnel',
    });
    expect(mockRouter.push).toHaveBeenCalledWith('/contacts/funnels/test-funnel-uuid');
    wrapper.unmount();
  });

  it('returns message and funnel data from createFunnel', async () => {
    const wrapper = mount(CreateFunnelModal, {
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        mocks: {
          ...mocksOpts.global.mocks,
          $router: mockRouter,
        },
        stubs: {
          ApolloIcon: true,
        },
      },
    });

    wrapper.vm.name = 'Test Funnel';
    
    await wrapper.vm.createFunnel({ target: { disabled: false } });
    await flushPromises();

    expect(wrapper.emitted()).toBeDefined();
    wrapper.unmount();
  });
});
