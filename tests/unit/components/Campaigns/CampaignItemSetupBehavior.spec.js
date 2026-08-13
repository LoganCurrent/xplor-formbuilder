import { mount } from '@vue/test-utils';
import CampaignItemSetupBoth from '@/components/Campaigns/Campaign/CampaignItemSetupBoth';
import * as api from '@/api';
import { cloneDeep } from 'lodash';
import { campaignItemSetupData } from './mocks';
import flushPromises from 'flush-promises';
import { createDefaultMocks, findWrapperMatching } from 'tests/test-helpers';
import { nextTick } from 'vue';

jest.mock('@/api', () => ({
  applyTemplateProperties: jest.fn().mockReturnValue([]),
  fetchLocations: jest.fn().mockReturnValue([]),
  getContactListsAvailableConditionTypes: jest.fn().mockReturnValue(
    Promise.resolve({
      conditions: [
        {
          id: 1026,
          uuid: '15929b17-3492-4bc6-91c2-253f7022b3b5',
          name: 'Is marked as unsubscribed to SMS',
          description: 'Contacts that are unsubscribed to SMS.',
          long_description: 'Contacts that are unsubscribed to SMS.',
          category: 'profile',
          unique: true,
          vendor: 'brandbot',
          created_at: '2019-10-30 13:13:47',
          updated_at: '2019-10-30 13:13:47',
          deleted_at: null,
          real_time: false,
          is_logging_dev_version: false,
          run_dev_version_only: false,
          external_access_group_id: null,
        },
      ],
      categories: ['all'],
      locations: [],
    })
  ),
  saveSmartRule: jest.fn().mockReturnValue(Promise.resolve({})),
}));

describe('CampaignItemSetupBehavior.vue', () => {
  const RenderComponent = (
    { newCustomAutomationSegment } = { newCustomAutomationSegment: false }
  ) => {
    const mocksOpts = createDefaultMocks({
      featureFlags: {
        newCustomAutomationSegment,
      },
    });
    return mount(CampaignItemSetupBoth, {
      stubs: ['router-view'],
      ...mocksOpts,
      propsData: cloneDeep({
        campaignItemProp: campaignItemSetupData.campaignItem,
        campaign: { name: campaignItemSetupData.name },
      }),
    });
  };
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('Should not render new Custom Automation Segment button when feature flag is off', async () => {
    const wrapper = RenderComponent({ newCustomAutomationSegment: false });
    await nextTick();
    expect(
      wrapper.find('[data-testid="create-automation-segment"]').exists()
    ).toBe(false);
  });

  it('Should render new Custom Automation Segment button', async () => {
    const wrapper = RenderComponent({ newCustomAutomationSegment: true });
    await nextTick();

    expect(
      wrapper.find('[data-testid="create-automation-segment"]').exists()
    ).toBe(true);
  });

  it('Should successfully add new custom segment when feature flag is off', async () => {
    const wrapper = RenderComponent({ newCustomAutomationSegment: false });
    await nextTick();

    const customRuleButton = wrapper
      .findAll('.option .header')
      .filter((node) => node.text().trim() === 'Custom Rule')
      .at(0);

    expect(customRuleButton.exists()).toBe(true);
    customRuleButton.trigger('click');

    await nextTick();

    expect(
      wrapper.find('[data-testid="conditions-sidebar-wrapper"]').exists()
    ).toBe(true);

    // Checks that custom rules are empty
    expect(wrapper.vm.campaignItem.behavior_rule.rule).toBe(null);

    const button = wrapper.find('[data-testid="add-condition"]');
    await button.trigger('click');
    await flushPromises();
    await nextTick();

    const option = findWrapperMatching(
      wrapper.findAll('*'),
      (node) => node.text() === 'Is marked as unsubscribed to SMS'
    );

    expect(option.exists()).toBe(true);
    option.trigger('click');
    await nextTick();

    const saveConditionButton = wrapper.find(
      '[data-testid="unsubscribed-to-sms-condition-save-button"]'
    );
    expect(saveConditionButton.exists()).toBe(true);
    // Triggering click on the Save Condition button to save the selected condition
    saveConditionButton.trigger('click');

    await flushPromises();
    await nextTick();

    // Saving condition
    const saveButton = wrapper.find(
      '.conditions-sidebar-footer.old .xpl-button'
    );
    expect(saveButton.exists()).toBe(true);

    await saveButton.trigger('click');
    await nextTick();

    expect(api.saveSmartRule).toHaveBeenCalled();
    const saveCall = api.saveSmartRule.mock.calls[0][0];
    expect(JSON.parse(saveCall.rule)).toHaveLength(1);

    await flushPromises();
    await nextTick();

    // Check that sidebar is closed
    expect(
      wrapper.find('[data-testid="conditions-sidebar-wrapper"]').exists()
    ).toBe(false);
  });

  it('Should successfully add new custom segment with new Custom Automation Segment', async () => {
    const wrapper = RenderComponent({ newCustomAutomationSegment: true });
    await nextTick();

    expect(
      wrapper.find('[data-testid="conditions-sidebar-header"]').exists()
    ).toBe(false);

    await wrapper
      .find('[data-test-create-new-custom-automation-button]')
      .trigger('click');
    await nextTick();

    expect(
      wrapper.find('[data-testid="conditions-sidebar-header"]').exists()
    ).toBe(true);

    const option = findWrapperMatching(
      wrapper.findAll('*'),
      (node) => node.text() === 'Is marked as unsubscribed to SMS'
    );
    expect(option.exists()).toBe(true);
    option.trigger('click');
    await nextTick();

    expect(wrapper.find('[data-testid="custom-automation-sidebar-footer"]'));

    // Verifying the Save Condition button is displayed
    const saveConditionButton = wrapper.find(
      '[data-testid="sidebar-footer-save-button"]'
    );
    expect(saveConditionButton.exists()).toBe(true);
    expect(saveConditionButton.text()).toEqual('Save Condition');
    saveConditionButton.trigger('click');
    await flushPromises();
    await nextTick();
  });
});
