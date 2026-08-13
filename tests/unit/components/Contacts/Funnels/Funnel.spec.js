import authAxios from '@/api/AuthAxios';
import Funnel from '@/components/Contacts/Funnels/Funnel.vue';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPut,
  setupIntegrationsAuthAxiosDelete,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

const mockFunnel = {
  funnel: {
    id: 1,
    uuid: 'test-funnel-uuid',
    name: 'Sales Funnel',
    updated_at: '2024-01-01 10:00:00',
  },
  stages: [
    { id: 1, name: 'Lead', count: 5, __id: 1 },
    { id: 2, name: 'Qualified', count: 3, __id: 2 },
  ],
};

const mockContacts = {
  contacts: [
    {
      id: 1,
      uuid: 'contact-uuid-1',
      email: 'test1@example.com',
      first_name: 'John',
      last_name: 'Doe',
      created_at: '2024-01-01 09:00:00',
    },
    {
      id: 2,
      uuid: 'contact-uuid-2',
      email: 'test2@example.com',
      first_name: 'Jane',
      last_name: 'Smith',
      created_at: '2024-01-02 10:00:00',
    },
  ],
};

describe('Funnel.vue - funnels.api integration', () => {
  let mocksOpts;
  let mockRouter;

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();

    setupIntegrationsAuthAxiosGet({
      'funnels/test-funnel-uuid': mockFunnel,
      'funnels/stages/1/contacts': mockContacts,
      'funnels/stages/2/contacts': { contacts: [] },
    });

    setupIntegrationsAuthAxiosPut({
      'funnels/1': { message: 'Funnel updated successfully.' },
    });

    setupIntegrationsAuthAxiosDelete({
      'funnels/1': { message: 'Funnel deleted successfully.' },
    });

    mockRouter = {
      push: jest.fn(),
    };

    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('loads funnel data via getFunnel on mount', async () => {
    const wrapper = mount(Funnel, {
      propsData: { uuid: 'test-funnel-uuid' },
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

    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith('funnels/test-funnel-uuid');
    expect(wrapper.vm.funnel).toEqual(mockFunnel.funnel);
    expect(wrapper.vm.stages).toHaveLength(2);
    expect(wrapper.vm.stages[0].name).toBe('Lead');
    wrapper.unmount();
  });

  it('returns funnel and stages from getFunnel', async () => {
    const wrapper = mount(Funnel, {
      propsData: { uuid: 'test-funnel-uuid' },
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

    await flushPromises();

    expect(wrapper.vm.funnel.uuid).toBe('test-funnel-uuid');
    expect(wrapper.vm.stages).toEqual(mockFunnel.stages);
    wrapper.unmount();
  });

  it('loads contacts for a stage via getContactsInStage', async () => {
    const wrapper = mount(Funnel, {
      propsData: { uuid: 'test-funnel-uuid' },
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

    await flushPromises();

    await wrapper.vm.selectStage({ id: 1, name: 'Lead' });
    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith('funnels/stages/1/contacts');
    expect(wrapper.vm.contacts).toHaveLength(2);
    expect(wrapper.vm.contacts[0].email).toBe('test1@example.com');
    wrapper.unmount();
  });

  it('updates funnel name via updateFunnel', async () => {
    const wrapper = mount(Funnel, {
      propsData: { uuid: 'test-funnel-uuid' },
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

    await flushPromises();

    wrapper.vm.funnel.name = 'Updated Funnel Name';
    await wrapper.vm.editName();
    await flushPromises();

    expect(authAxios.put).toHaveBeenCalledWith('funnels/1', {
      name: 'Updated Funnel Name',
    });
    wrapper.unmount();
  });

  it('adds new stage via updateFunnel', async () => {
    const wrapper = mount(Funnel, {
      propsData: { uuid: 'test-funnel-uuid' },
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

    await flushPromises();

    wrapper.vm.stage = 'Closed Won';
    wrapper.vm.adding = true;

    const mockEvent = { target: { disabled: false } };
    await wrapper.vm.addStage(mockEvent);
    await flushPromises();

    expect(authAxios.put).toHaveBeenCalledWith('funnels/1', {
      stage: 'Closed Won',
    });
    expect(wrapper.vm.stage).toBe('');
    expect(wrapper.vm.adding).toBe(false);
    wrapper.unmount();
  });

  it('deletes funnel via deleteFunnel', async () => {
    global.confirm = jest.fn(() => true);

    const wrapper = mount(Funnel, {
      propsData: { uuid: 'test-funnel-uuid' },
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

    await flushPromises();

    await wrapper.vm.deleteFunnel();
    await flushPromises();

    expect(authAxios.delete).toHaveBeenCalledWith('funnels/1');
    expect(mockRouter.push).toHaveBeenCalledWith('/contacts/funnels');
    wrapper.unmount();
  });

  it('exports the funnel using the URL-aware account uuid', async () => {
    const openSpy = jest.spyOn(window, 'open').mockImplementation(() => {});
    mocksOpts.mocks.$store.getters.accountContextUuid = 'route-account-uuid';

    const wrapper = mount(Funnel, {
      propsData: { uuid: 'test-funnel-uuid' },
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

    await flushPromises();

    wrapper.vm.exportToCSV();

    expect(openSpy).toHaveBeenCalledWith(
      `${process.env.VUE_APP_API_URL}funnels/export/1?uuid=route-account-uuid`
    );
    openSpy.mockRestore();
    wrapper.unmount();
  });
});
