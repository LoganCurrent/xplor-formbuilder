import { shallowMount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import authAxios from '@/api/AuthAxios';
import TemplatePreview from '@/components/Campaigns/TemplatePreview.vue';
import { createDefaultMocks } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => jest.requireActual('@/api'));

const mockTemplateResponse = {
  campaign_template: {
    id: 5,
    name: 'Welcome Series',
    description: 'Onboard new members',
  },
  campaign_items: {
    emails: [
      {
        id: 1,
        name: 'Day 1 Email',
        time_rule: { choice: 'relative', relative: 'Immediately' },
        behavior_rule: null,
      },
    ],
    tasks: [],
  },
};

describe('TemplatePreview.vue', () => {
  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'campaigns/templates/*': mockTemplateResponse,
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('loads campaign template via authAxios on create', async () => {
    const mocksOpts = createDefaultMocks();
    const wrapper = shallowMount(TemplatePreview, {
      ...mocksOpts,
      propsData: { campaignTemplateId: 5 },
      stubs: {
        ApolloIcon: true,
        RuleEnglishHybrid: true,
      },
    });

    await flushPromises();

    expect(authAxios.get).toHaveBeenCalledWith('campaigns/templates/5');
    expect(wrapper.vm.campaign_template).toEqual(
      mockTemplateResponse.campaign_template
    );
    expect(wrapper.vm.campaign_items).toEqual(
      mockTemplateResponse.campaign_items
    );
  });
});
