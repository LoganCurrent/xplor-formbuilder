import { mount } from '@vue/test-utils';
import EventBus from '@/event-bus';
import CampaignItemSetup from '@/components/Campaigns/Campaign/CampaignItemSetup';
import { campaignItemSetupData } from './mocks.js';
import { createDefaultMocks } from 'tests/test-helpers';
import authAxios from '@/api/AuthAxios';
import flushPromises from 'flush-promises';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPut,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';

jest.mock('@/api/AuthAxios');

describe('CampaignItemSetup.vue', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosPut({
      'campaigns/items/*': {},
    });
    setupIntegrationsAuthAxiosPost({
      'v2/smart-rules': { message: 'ok' },
    });
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });
  it('renders the "Learn More" links with the correct hrefs', () => {
    const wrapper = mount(CampaignItemSetup, {
      propsData: {
        campaign: campaignItemSetupData.campaign,
        campaignItemProp: campaignItemSetupData.campaignItem,
      },
      ...createDefaultMocks(),
    });

    const learnMoreLink = wrapper.find(
      'a[href="https://docs.brandbot.com/en/articles/5725089-timing-in-auto-campaigns"]'
    );
    const timeDelayWithAdditionalRuleLink = wrapper.find(
      'a[href="https://docs.brandbot.com/en/articles/5725089-timing-in-auto-campaigns#h_705919a93f"]'
    );
    const whenARuleIsAMetLink = wrapper.find(
      'a[href="https://docs.brandbot.com/en/articles/5725089-timing-in-auto-campaigns#h_a3d981b0b7"]'
    );

    expect(learnMoreLink.exists()).toBe(true);
    expect(timeDelayWithAdditionalRuleLink.exists()).toBe(true);
    expect(whenARuleIsAMetLink.exists()).toBe(true);

    expect(learnMoreLink.text()).toBe('Learn More');
    expect(timeDelayWithAdditionalRuleLink.text()).toBe('Learn More');
    expect(whenARuleIsAMetLink.text()).toBe('Learn More');

    expect(learnMoreLink.attributes('target')).toBe('_blank');
    expect(timeDelayWithAdditionalRuleLink.attributes('target')).toBe('_blank');
    expect(whenARuleIsAMetLink.attributes('target')).toBe('_blank');
  });

  it('hideButtons returns true when campaign sync_type is rules_only', () => {
    const wrapper = mount(CampaignItemSetup, {
      propsData: {
        campaign: { sync_type: 'rules_only' },
        campaignItemProp: campaignItemSetupData.campaignItem,
      },
      ...createDefaultMocks({
        getters: { isStaff: false, hqAdminPermission: false },
        state: { user: { id: 999 } },
      }),
    });

    expect(wrapper.vm.hideButtons).toBe(true);
  });

  it('persist_time_rule calls updateCampaignItem and does not call saveSmartRule', async () => {
    const refreshSpy = jest.spyOn(EventBus, '$emit');

    const campaignItemProp = {
      ...campaignItemSetupData.campaignItem,
      time_rule: {
        choice: 'behavior',
        relative: 'Days',
        relative_count: 2,
      },
    };

    mount(CampaignItemSetup, {
      propsData: {
        campaign: {},
        campaignItemProp,
      },
      ...createDefaultMocks(),
    });

    EventBus.$emit('campaign_item.persist_time_rule');
    await flushPromises();

    expect(authAxios.put).toHaveBeenCalledWith(
      `campaigns/items/${campaignItemProp.id}`,
      {
        choice: 'behavior',
        relative: 'Days',
        relative_count: 2,
      }
    );
    expect(authAxios.post).not.toHaveBeenCalledWith(
      'v2/smart-rules',
      expect.anything()
    );
    expect(refreshSpy).toHaveBeenCalledWith('campaign_items_list.refresh');
    expect(refreshSpy).toHaveBeenCalledWith('campaign_item.refresh');

    refreshSpy.mockRestore();
  });
});
