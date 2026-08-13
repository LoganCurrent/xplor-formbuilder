import { shallowMount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import authAxios from '@/api/AuthAxios';
import CreateCampaignsTemplate from '@/components/Campaigns/CreateCampaignsTemplate.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

const mockTemplatesResponse = {
  templates: {
    purposes: {
      Retention: {
        suites: {
          'Welcome Series': [{ id: 10, name: 'New Member Welcome' }],
        },
      },
    },
  },
};

describe('CreateCampaignsTemplate.vue', () => {
  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'campaigns/templates': mockTemplatesResponse,
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('loads campaign templates via authAxios on create', async () => {
    const wrapper = shallowMount(CreateCampaignsTemplate, {
      ...createDefaultMocks(),
      stubs: {
        TemplatePreview: true,
        NameCampaignModal: true,
        ApolloIcon: true,
      },
    });

    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith('campaigns/templates');
    expect(wrapper.vm.templates).toEqual(mockTemplatesResponse.templates);
    expect(wrapper.vm.selectedSuite).toEqual([
      { id: 10, name: 'New Member Welcome' },
    ]);
  });
});
