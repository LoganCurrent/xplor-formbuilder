import { mount } from '@vue/test-utils';
import CampaignItemSetupBoth from '@/components/Campaigns/Campaign/CampaignItemSetupBoth';
import flushPromises from 'flush-promises';
import * as api from '@/api';
import { cloneDeep } from 'lodash';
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

const propsData = {
  campaignItemProp: {
    id: 1234,
    uuid: 'test-item-i',
    campaign_id: 4321,
    type: 'email',
    type_id: null,
    assigned_user_id: null,
    assigned_type: null,
    name: '20:00',
    time_rule: {
      choice: 'both',
      relative: 'Immediately',
      relative_count: 1,
    },
    tags: '{"tags": [], "action": null}',
    sms: '{"body": ""}',
    behavior_contact_list_id: 1429649,
    turned_on_at: null,
    paused_at: null,
    created_at: '2025-02-19 19:06:47',
    updated_at: '2025-02-19 19:06:47',
    deleted_at: null,
    scheduled_emails: 0,
    sync_type: null,
    behavior_rule: {
      id: 1429649,
      uuid: 'test-uuid',
      account_id: 3494,
      legacy_id: null,
      name: 'campaign-item-behavior-2000',
      rule: null,
      private: true,
      job_run_bucket: 60,
      created_at: '2025-02-19 19:06:47',
      updated_at: '2025-02-19 19:06:47',
      deleted_at: null,
      real_time: false,
      service_type: null,
      source_id: null,
      hidden: 0,
      total: 0,
    },
    email: null,
    assigned_user: null,
  },
};
describe('CampaignItemSetupBoth.vue', () => {
  const RenderComponent = (
    { newCustomAutomationSegment } = { newCustomAutomationSegment: false }
  ) => {
    return mount(CampaignItemSetupBoth, {
      stubs: ['router-view'],
      ...createDefaultMocks({
        featureFlags: {
          newCustomAutomationSegment,
        },
      }),
      propsData: cloneDeep(propsData),
    });
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  const addNewCondition = async ({ wrapper }) => {
    const isNewAutomationSegment =
      wrapper.vm.$store.getters.featureFlags.newCustomAutomationSegment;
    if (!isNewAutomationSegment) {
      const button = wrapper.find('[data-testid="add-condition"]');
      await button.trigger('click');
    }
    await flushPromises();
    await nextTick();

    // Triggering selection of the specific condition option ('Is marked as unsubscribed to SMS')
    const option = findWrapperMatching(
      wrapper.findAll('*'),
      (node) => node.text() === 'Is marked as unsubscribed to SMS'
    );

    expect(option.exists()).toBe(true);
    option.trigger('click');
    await nextTick();

    if (isNewAutomationSegment) {
      expect(wrapper.find('[data-testid="custom-automation-sidebar-footer"]'));
      // Verifying the Save Condition button is displayed
      const saveConditionButton = wrapper.find(
        '[data-testid="sidebar-footer-save-button"]'
      );
      expect(saveConditionButton.exists()).toBe(true);
      expect(saveConditionButton.text()).toEqual('Save Condition');
      saveConditionButton.trigger('click');
    } else {
      const saveConditionButton = wrapper.find(
        '[data-testid="unsubscribed-to-sms-condition-save-button"]'
      );
      expect(saveConditionButton.exists()).toBe(true);
      // Triggering click on the Save Condition button to save the selected condition
      saveConditionButton.trigger('click');
    }

    await flushPromises();
    await nextTick();
  };

  it('should add new custom condition for campaign item task', async () => {
    const wrapper = RenderComponent();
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

    await addNewCondition({ wrapper });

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

  it('should render new Custom Automation Segment with new sidebar', async () => {
    const wrapper = RenderComponent({ newCustomAutomationSegment: true });
    await nextTick();

    expect(
      wrapper.find('[data-testid="create-automation-segment"]').exists()
    ).toBe(true);
    await wrapper
      .find('[data-testid="create-automation-segment-button"]')
      .trigger('click');

    await nextTick();

    expect(
      wrapper.find('[data-testid="conditions-sidebar-header-title"]').exists()
    ).toBe(true);

    // Checks that custom rules are empty
    expect(wrapper.vm.campaignItem.behavior_rule.rule).toBe(null);

    await addNewCondition({ wrapper });

    const saveConditionButton = wrapper.find(
      '[data-testid="sidebar-footer-save-button"]'
    );
    expect(saveConditionButton.exists()).toBe(true);
    expect(saveConditionButton.text()).toEqual('Save Custom Segment');

    await wrapper
      .find('[data-testid="sidebar-footer-save-button"]')
      .trigger('click');
    await nextTick();
    expect(api.saveSmartRule).toHaveBeenCalled();
    const saveCall = api.saveSmartRule.mock.calls[0][0];
    expect(JSON.parse(saveCall.rule)).toHaveLength(1);

    await flushPromises();
    await nextTick();

    // Check that sidebar is closed
    expect(
      wrapper.find('[data-testid="conditions-sidebar-header-title"]').exists()
    ).toBe(false);
  });
});
