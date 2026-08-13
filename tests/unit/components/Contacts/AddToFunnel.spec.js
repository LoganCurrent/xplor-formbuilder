import authAxios from '@/api/AuthAxios';
import AddToFunnel from '@/components/Contacts/AddToFunnel.vue';
import { mount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

describe('AddToFunnel.vue - funnels.api integration', () => {
  let mocksOpts;

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    
    setupIntegrationsAuthAxiosGet({
      'contacts/funnels/42': {
        stages: [
          {
            id: 1,
            funnel: 'Sales Funnel',
            stage: 'Lead',
            created_at: '2024-01-01',
          },
        ],
      },
      'funnels/stages': {
        funnels: [
          { id: 1, stage: 'Sales Funnel - Lead' },
          { id: 2, stage: 'Sales Funnel - Qualified' },
        ],
      },
    });

    setupIntegrationsAuthAxiosPost({
      'funnels/contact': { message: 'Contact added to funnel stage.' },
      'funnels/contact/remove': { message: 'Contact removed from funnel stage.' },
    });

    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('loads contact funnel stages via stagesForContact on mount', async () => {
    const wrapper = mount(AddToFunnel, {
      propsData: { contactId: 42 },
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        stubs: {
          ApolloFilterableSelect: true,
          ApolloIcon: true,
          BBLoader: true,
        },
      },
    });

    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith('contacts/funnels/42');
    expect(wrapper.vm.contact_stages).toHaveLength(1);
    expect(wrapper.vm.contact_stages[0].stage).toBe('Lead');
    wrapper.unmount();
  });

  it('loads funnel stages via funnelsWithStages on mount', async () => {
    const wrapper = mount(AddToFunnel, {
      propsData: { contactId: 42 },
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        stubs: {
          ApolloFilterableSelect: true,
          ApolloIcon: true,
          BBLoader: true,
        },
      },
    });

    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith('funnels/stages');
    expect(wrapper.vm.funnels).toHaveLength(2);
    expect(wrapper.vm.funnels[0].stage).toBe('Sales Funnel - Lead');
    wrapper.unmount();
  });

  it('adds contact to funnel stage via addContactToFunnel', async () => {
    const wrapper = mount(AddToFunnel, {
      propsData: { contactId: 42 },
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        stubs: {
          ApolloFilterableSelect: true,
          ApolloIcon: true,
          BBLoader: true,
        },
      },
    });

    await flushPromises();

    wrapper.vm.stage = { id: 1 };
    wrapper.vm.add_to_funnel = true;

    await wrapper.vm.addToStage();
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('funnels/contact', {
      contact_id: 42,
      stage_id: 1,
    });
    expect(wrapper.vm.add_to_funnel).toBe(false);
    wrapper.unmount();
  });

  it('removes contact from funnel stage via removeContactFromFunnel', async () => {
    global.confirm = jest.fn(() => true);

    const wrapper = mount(AddToFunnel, {
      propsData: { contactId: 42 },
      ...mocksOpts,
      global: {
        ...mocksOpts.global,
        stubs: {
          ApolloFilterableSelect: true,
          ApolloIcon: true,
          BBLoader: true,
        },
      },
    });

    await flushPromises();

    const testStage = { id: 1 };
    await wrapper.vm.removeFromFunnel(testStage);
    await flushPromises();

    expect(authAxios.post).toHaveBeenCalledWith('funnels/contact/remove', {
      contact_id: 42,
      stage_id: 1,
    });
    wrapper.unmount();
  });
});
