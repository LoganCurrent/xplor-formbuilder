import { shallowMount } from '@vue/test-utils';
import { nextTick } from 'vue';
import TargetedSMS from '@/components/TargetedSMS/TargetedSMS.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import flushPromises from 'flush-promises';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('TargetedSMS/TargetedSMS.vue', () => {
  let wrapper;

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('fetches and displays targeted SMS on load', async () => {
    const mockTargetedSMS = [
      {
        id: 1,
        uuid: 'sms-uuid-1',
        name: 'Summer Campaign SMS',
        updated_at: '2025-06-15T10:00:00Z',
        sent: false,
      },
      {
        id: 2,
        uuid: 'sms-uuid-2',
        name: 'Winter Promotion SMS',
        updated_at: '2025-07-20T14:30:00Z',
        sent: true,
      },
    ];

    setupIntegrationsAuthAxiosGet({
      'apps/targeted-sms': { targeted_sms: { data: mockTargetedSMS } },
    });

    const mocksOpts = createDefaultMocks();
    wrapper = shallowMount(TargetedSMS, {
      ...mocksOpts,
      stubs: ['ApolloButton', 'ApolloInput', 'BbCard'],
    });

    await flushPromises();

    expect(wrapper.vm.targeted_sms.data).toEqual(mockTargetedSMS);
    expect(wrapper.vm.filteredTargeted).toHaveLength(2);
    expect(wrapper.vm.filteredTargeted[0].name).toBe('Summer Campaign SMS');
    expect(wrapper.vm.filteredTargeted[1].name).toBe('Winter Promotion SMS');
  });

  it('displays empty array when no targeted SMS exist', async () => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'apps/targeted-sms': { targeted_sms: { data: [] } },
    });

    const mocksOpts = createDefaultMocks();
    wrapper = shallowMount(TargetedSMS, {
      ...mocksOpts,
      stubs: ['ApolloButton', 'ApolloInput', 'BbCard'],
    });

    await flushPromises();

    expect(wrapper.vm.targeted_sms.data).toEqual([]);
    expect(wrapper.vm.filteredTargeted).toEqual([]);
  });

  it('creates a new targeted SMS and redirects to detail page', async () => {
    const mockExistingSMS = [];
    const mockNewSMS = {
      uuid: 'new-sms-uuid',
      name: 'New SMS Campaign',
    };

    setupIntegrationsAuthAxiosGet({
      'apps/targeted-sms': { targeted_sms: { data: mockExistingSMS } },
    });

    setupIntegrationsAuthAxiosPost({
      'apps/targeted-sms': {
        targeted_sms: mockNewSMS,
      },
    });

    const mocksOpts = createDefaultMocks();
    const mockMessage = jest.fn();
    const mockRouter = {
      push: jest.fn(),
    };

    wrapper = shallowMount(TargetedSMS, {
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        mocks: {
          ...mocksOpts.global.mocks,
          $message: mockMessage,
          $router: mockRouter,
        },
      },
      stubs: ['ApolloButton', 'ApolloInput', 'BbCard'],
    });

    await flushPromises();

    await wrapper.vm.postTargeted('New SMS Campaign');
    await flushPromises();

    expect(mockRouter.push).toHaveBeenCalledWith(
      '/apps/targeted-sms/new-sms-uuid'
    );
    expect(mockMessage).toHaveBeenCalledWith({
      type: 'success',
      message: { targeted_sms: mockNewSMS },
    });
  });

  it('handles create targeted SMS error', async () => {
    setupIntegrationsAuthAxiosGet({
      'apps/targeted-sms': { targeted_sms: { data: [] } },
    });

    setupIntegrationsAuthAxiosPost({
      'apps/targeted-sms': () => {
        throw new Error('Failed to create SMS');
      },
    });

    const mocksOpts = createDefaultMocks();
    const mockMessage = jest.fn();

    wrapper = shallowMount(TargetedSMS, {
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        mocks: {
          ...mocksOpts.global.mocks,
          $message: mockMessage,
        },
      },
      stubs: ['ApolloButton', 'ApolloInput', 'BbCard'],
    });

    await flushPromises();

    await wrapper.vm.postTargeted('New SMS Campaign');
    await flushPromises();

    expect(mockMessage).toHaveBeenCalledWith({
      type: 'error',
      message: expect.any(Error),
    });
  });

  it('handles fetch targeted SMS error', async () => {
    setupIntegrationsAuthAxiosGet({
      'apps/targeted-sms': () => {
        throw new Error('Failed to fetch SMS');
      },
    });

    const mocksOpts = createDefaultMocks();
    const mockMessage = jest.fn();

    wrapper = shallowMount(TargetedSMS, {
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        mocks: {
          ...mocksOpts.global.mocks,
          $message: mockMessage,
        },
      },
      stubs: ['ApolloButton', 'ApolloInput', 'BbCard'],
    });

    await flushPromises();

    expect(wrapper.vm.loading).toBe(false);
    expect(mockMessage).toHaveBeenCalledWith({
      type: 'error',
      message: expect.any(Error),
    });
  });

  it('sets loading state correctly during fetch', async () => {
    setupIntegrationsAuthAxiosGet({
      'apps/targeted-sms': { targeted_sms: { data: [] } },
    });

    const mocksOpts = createDefaultMocks();
    wrapper = shallowMount(TargetedSMS, {
      ...mocksOpts,
      stubs: ['ApolloButton', 'ApolloInput', 'BbCard'],
    });

    expect(wrapper.vm.loading).toBe(true);

    await flushPromises();

    expect(wrapper.vm.loading).toBe(false);
  });
});
