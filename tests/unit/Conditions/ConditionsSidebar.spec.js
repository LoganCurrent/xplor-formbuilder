import { mount } from '@vue/test-utils';
import ConditionsSidebarHybrid from '@/components/Contacts/ContactLists/Conditions/ConditionsSidebarHybrid';
import ConditionsSidebar from '@/components/Contacts/ContactLists/Conditions/ConditionsSidebar.vue';
import flushPromises from 'flush-promises';
import {
  CONDITIONS_SIDEBAR_PROPS_DATA,
  MILESTONE_RULE,
} from './mocks/conditions.mocks';
import EventBus from '@/event-bus';
import authAxios from '@/api/AuthAxios';
import * as api from '@/api';
import { createDefaultMocks, findWrapperMatching } from 'tests/test-helpers';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosGet,
  setupIntegrationsAuthAxiosPost,
} from 'tests/mock-data/auth-axios';
import { nextTick } from 'vue';

jest.mock('@/api/AuthAxios');
jest.mock('@/api', () => ({
  ...jest.requireActual('@/api'),
  applyTemplateProperties: jest.fn().mockReturnValue([]),
  getContactListsAvailableConditionTypesUIA: jest
    .fn()
    .mockReturnValue(Promise.resolve([])),
  getConditionTypeUIA: jest.fn().mockReturnValue(Promise.resolve({})),
}));

describe('ConditionsSidebar.vue', () => {
  let mocksOpts;

  const conditionTypesResponse = {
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
  };

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosGet({
      'contacts/lists/condition-types/mindbody': conditionTypesResponse,
    });
    setupIntegrationsAuthAxiosPost({
      'contacts/lists/smart-rule': {},
    });
    mocksOpts = createDefaultMocks();
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  const getWrapper = ({ isUIAVendor, isFeatureFlagEnabled, props }) => {
    mocksOpts.mocks.$store.getters.isUIAVendor = isUIAVendor;
    mocksOpts.mocks.$store.getters.featureFlags.newCustomAutomationSegment =
      isFeatureFlagEnabled;

    return mount(ConditionsSidebarHybrid, {
      ...mocksOpts,
      propsData: props || CONDITIONS_SIDEBAR_PROPS_DATA,
    });
  };

  afterEach(() => {
    jest.resetModules();
    document.body.classList.remove('stop-scroll');
  });

  it('Renders Sidebar Header for non UIA Vendor', async () => {
    const wrapper = getWrapper({
      isFeatureFlagEnabled: true,
      isUIAVendor: false,
    });
    const header = wrapper.find(
      '[data-testid="conditions-sidebar-header-title"]'
    );
    expect(
      wrapper.find('[data-testid="conditions-sidebar-wrapper"]').exists()
    ).toBe(true);

    expect(header.exists()).toBe(true);
    expect(header.text()).toEqual('Custom Automation Segment');
  });

  it('Renders Sidebar Header and specific content on adding new condition', async () => {
    const wrapper = getWrapper({
      isFeatureFlagEnabled: true,
      isUIAVendor: false,
    });

    // Verifying that the 'Add Another Condition' button is present
    const button = wrapper.find('[data-testid="add-another-condition"]');
    expect(button.exists()).toBe(true);

    // Triggering click on the 'Add Another Condition' button
    button.trigger('click');
    await flushPromises();
    await nextTick();

    // Verifying the condition selector is displayed
    const element = wrapper.find('[data-testid="condition-selector"]');
    expect(element.exists()).toBe(true);

    // Verifying that both headers are present
    const header = wrapper.find('[data-testid="rule-header"]');
    expect(header.exists()).toBe(true);
    expect(header.text()).toContain('Add New Condition');
    expect(
      wrapper.find('[data-testid="conditions-sidebar-header-title"]').text()
    ).toEqual('Custom Automation Segment');
  });

  it('Renders Sidebar Header for non UIA Vendor', async () => {
    const wrapper = getWrapper({
      isFeatureFlagEnabled: true,
      isUIAVendor: true,
    });

    expect(
      wrapper.find('[data-testid="conditions-sidebar-wrapper"]').exists()
    ).toBe(true);

    const header = wrapper.find('[data-testid="conditions-sidebar-header"]');
    expect(header.exists()).toBe(true);
    expect(header.text()).toContain('Custom Automation Segment');
  });

  it('Renders Sidebar Header with functional close button ', async () => {
    const wrapper = getWrapper({
      isFeatureFlagEnabled: true,
      isUIAVendor: false,
    });

    const closeButton = wrapper.find(
      '[data-testid="sidebar-header-close-button"]'
    );

    const emitSpy = jest.spyOn(EventBus, '$emit');

    expect(closeButton.exists()).toBe(true);
    closeButton.trigger('click');

    expect(emitSpy).toHaveBeenCalledWith(
      'contact_list.conditions_sidebar.close'
    );
  });

  it('Doesnt render new Sidebar Header when feature flag is turned off', async () => {
    const wrapper = getWrapper({
      isFeatureFlagEnabled: false,
      isUIAVendor: false,
    });

    const sidebarHeader = wrapper.find(
      '[data-testid="conditions-sidebar-header-container"]'
    );
    expect(sidebarHeader.exists()).toBe(false);
    expect(
      wrapper.find('[data-testid="conditions-sidebar-wrapper"]').exists()
    ).toBe(true);
  });

  const testSidebarFooterCloseButton = (wrapper) => {
    const emitSpy = jest.spyOn(EventBus, '$emit');

    const closeButton = wrapper.find(
      "[data-testid='sidebar-footer-close-button']"
    );
    expect(closeButton.exists()).toBe(true);
    closeButton.trigger('click');

    expect(emitSpy).toHaveBeenCalledWith(
      'contact_list.conditions_sidebar.close'
    );
  };

  it('Renders Footer with Close button on Sidebar', async () => {
    const wrapper = getWrapper({
      isFeatureFlagEnabled: true,
      isUIAVendor: false,
    });

    testSidebarFooterCloseButton(wrapper);
  });

  it('Renders Footer with Close button on UIA Sidebar', () => {
    const wrapper = getWrapper({
      isFeatureFlagEnabled: true,
      isUIAVendor: true,
    });

    testSidebarFooterCloseButton(wrapper);
  });

  it('Renders Footer with hidden Save button on UIA user when initial rule list is empty', async () => {
    const wrapper = getWrapper({
      isFeatureFlagEnabled: true,
      isUIAVendor: true,
      props: {
        ...CONDITIONS_SIDEBAR_PROPS_DATA,
        contact_list: {
          id: '123',
          rule: [],
        },
      },
    });

    expect(
      wrapper.find("[data-testid='sidebar-footer-save-button']").exists()
    ).toBe(false);
  });

  it('Renders Footer with hidden Save button when initial rule list is empty', async () => {
    const wrapper = getWrapper({
      isFeatureFlagEnabled: true,
      isUIAVendor: false,
      props: {
        ...CONDITIONS_SIDEBAR_PROPS_DATA,
        contact_list: {
          id: '123',
          rule: [],
        },
      },
    });
    await nextTick();

    expect(
      wrapper.find("[data-testid='sidebar-footer-save-button']").exists()
    ).toBe(false);
  });

  it('Renders Footer with disabled Save button when initial rule list is not empty', async () => {
    const wrapper = getWrapper({
      isFeatureFlagEnabled: true,
      isUIAVendor: false,
      props: {
        ...CONDITIONS_SIDEBAR_PROPS_DATA,
        contact_list: {
          id: '123',
          rule: [MILESTONE_RULE],
        },
      },
    });
    await nextTick();

    const saveButton = wrapper.find(
      "[data-testid='sidebar-footer-save-button']"
    );
    expect(saveButton.exists()).toBe(true);
    expect(saveButton.element.disabled).toBe(true);
  });

  it('enables Save Custom Segment button when updating an existing condition', async () => {
    const wrapper = getWrapper({
      isFeatureFlagEnabled: true,
      isUIAVendor: false,
      props: {
        ...CONDITIONS_SIDEBAR_PROPS_DATA,
        contact_list: {
          id: '123',
          rule: [MILESTONE_RULE],
        },
      },
    });
    await nextTick();

    const saveButton = wrapper.find(
      "[data-testid='sidebar-footer-save-button']"
    );
    expect(saveButton.exists()).toBe(true);
    expect(saveButton.element.disabled).toBe(true);

    // Click on existing rule to enter edit mode
    const ruleHeader = wrapper.find('.conditions-rule .header');
    expect(ruleHeader.exists()).toBe(true);
    ruleHeader.trigger('click');
    await nextTick();
    await flushPromises();

    // Simulate committing the edited condition (modified payload)
    const modifiedRule = {
      ...MILESTONE_RULE,
      first_bound: 3,
    };
    EventBus.$emit('conditions_selection.commit', modifiedRule);
    await nextTick();

    // Save Custom Segment button should now be enabled
    const saveButtonAfterEdit = wrapper.find(
      "[data-testid='sidebar-footer-save-button']"
    );
    expect(saveButtonAfterEdit.exists()).toBe(true);
    expect(saveButtonAfterEdit.element.disabled).toBe(false);
  });

  const addNewCondition = async ({ wrapper }) => {
    // Triggering click on the 'Add Another Condition' button
    const button = wrapper.find('[data-testid="add-another-condition"]');
    button.trigger('click');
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

    // Verifying the Save Condition button is displayed
    const saveConditionButton = wrapper.find(
      '[data-testid="sidebar-footer-save-button"]'
    );
    expect(saveConditionButton.exists()).toBe(true);
    expect(saveConditionButton.text()).toEqual('Save Condition');

    expect(
      wrapper.find('[data-testid="custom-automation-sidebar-footer"]').exists()
    ).toBe(true);

    // Triggering click on the Save Condition button to save the selected condition
    saveConditionButton.trigger('click');
    await flushPromises();
    await nextTick();
  };

  it('Renders Conditions Options List on initial component mount when no conditions are added', async () => {
    const wrapper = getWrapper({
      isFeatureFlagEnabled: true,
      isUIAVendor: false,
      props: {
        contact_list: { rule: [] },
        enrollment: true,
        goalList: null,
        campaignItem: null,
      },
    });
    await flushPromises();
    await nextTick();

    expect(wrapper.find('[data-testid="add-condition"]').exists()).toBe(false);

    await flushPromises();
    await nextTick();
    const option = findWrapperMatching(
      wrapper.findAll('*'),
      (node) => node.text() === 'Is marked as unsubscribed to SMS'
    );

    expect(option.exists()).toBe(true);
  });

  it('Renders Cancel instead Close button when new condition is added', async () => {
    const wrapper = getWrapper({
      isFeatureFlagEnabled: true,
      isUIAVendor: false,
    });
    await nextTick();

    // Check that footer button has label Close
    expect(
      wrapper.find("[data-testid='sidebar-footer-close-button']").text()
    ).toBe('Close');

    await addNewCondition({ wrapper });

    const emitSpy = jest.spyOn(EventBus, '$emit');

    const cancelButton = wrapper.find(
      "[data-testid='sidebar-footer-close-button']"
    );

    expect(cancelButton.text()).toEqual('Cancel');
    cancelButton.trigger('click');
    await nextTick();
    await flushPromises();

    expect(emitSpy).toHaveBeenCalledWith(
      'contact_list.conditions_sidebar.close'
    );
    await flushPromises();
    await nextTick();

    expect(wrapper.vm.contact_list.rule.length).toBe(1);
  });

  it('Renders enabled Save Custom Segment button and loader when SaveSmartRule is clicked', async () => {
    const wrapper = getWrapper({
      isFeatureFlagEnabled: true,
      isUIAVendor: false,
    });

    await nextTick();

    // Check that loader is not visible
    expect(
      wrapper.find("[data-testid='sidebar-wrapper-loader']").exists()
    ).toBe(false);

    expect(
      wrapper.find("[data-testid='sidebar-footer-save-button']").element
        .disabled
    ).toBe(true);

    await addNewCondition({ wrapper });

    expect(wrapper.find("[data-testid='add-another-condition']").text()).toBe(
      'Add Another Condition'
    );

    // Changes applied, footer Save button should be visible
    const footerSaveButton = wrapper.find(
      "[data-testid='sidebar-footer-save-button']"
    );
    expect(footerSaveButton.exists()).toBe(true);
    expect(footerSaveButton.element.disabled).toBe(false);

    footerSaveButton.trigger('click');
    await nextTick();

    // Check that loader is visible
    expect(
      wrapper.find("[data-testid='sidebar-wrapper-loader']").exists()
    ).toBe(true);
    expect(authAxios.post).toHaveBeenCalledWith(
      'contacts/lists/smart-rule',
      expect.any(Object)
    );
  });

  it('after save with campaignItem, emits uia.condition.selection and persist_time_rule (not campaign_item.commit)', async () => {
    const emitSpy = jest.spyOn(EventBus, '$emit');
    const wrapper = getWrapper({
      isFeatureFlagEnabled: true,
      isUIAVendor: false,
      props: {
        ...CONDITIONS_SIDEBAR_PROPS_DATA,
        campaignItem: true,
      },
    });

    await nextTick();

    const sidebar = wrapper.findComponent(ConditionsSidebar);
    expect(sidebar.exists()).toBe(true);
    const target = { disabled: false, innerHTML: 'Save' };
    sidebar.vm.saveSmartRule({ target, srcElement: target });
    await flushPromises();
    await nextTick();

    expect(authAxios.post).toHaveBeenCalledWith(
      'contacts/lists/smart-rule',
      expect.any(Object)
    );
    expect(emitSpy).toHaveBeenCalledWith(
      'uia.condition.selection',
      expect.any(Array)
    );
    expect(emitSpy).toHaveBeenCalledWith('campaign_item.persist_time_rule');
    expect(emitSpy).not.toHaveBeenCalledWith('campaign_item.commit');

    emitSpy.mockRestore();
  });

  it('Renders Save Rule button with info text below it', async () => {
    const wrapper = getWrapper({
      isFeatureFlagEnabled: false, // Ensure the old sidebar is rendered
      isUIAVendor: true,
    });

    // Find the info text below the Save Rule button
    const infoText = wrapper.find('.save-info-text');
    expect(infoText.exists()).toBe(true);

    // Normalize the text to remove extra spaces and line breaks
    const normalizedText = infoText.text().replace(/\s+/g, ' ').trim();
    expect(normalizedText).toBe(
      'After you hit Save, it can take around 15 minutes for your segment to finish building in the background.'
    );
  });

  describe('Sidebar Scroll Behavior', () => {
    beforeEach(() => {
      // Ensure body doesn't have stop-scroll class before each test
      document.body.classList.remove('stop-scroll');
    });

    it('Adds stop-scroll class to body when mouse enters sidebar', async () => {
      const wrapper = getWrapper({
        isFeatureFlagEnabled: true,
        isUIAVendor: false,
      });

      expect(document.body.classList.contains('stop-scroll')).toBe(false);

      const sidebar = wrapper.find(
        '[data-testid="conditions-sidebar-wrapper"]'
      );
      expect(sidebar.exists()).toBe(true);

      await sidebar.trigger('mouseenter');

      expect(document.body.classList.contains('stop-scroll')).toBe(true);
    });

    it('Maintains stop-scroll class when mouse moves within sidebar', async () => {
      const wrapper = getWrapper({
        isFeatureFlagEnabled: true,
        isUIAVendor: false,
      });

      const sidebar = wrapper.find(
        '[data-testid="conditions-sidebar-wrapper"]'
      );

      await sidebar.trigger('mouseenter');
      expect(document.body.classList.contains('stop-scroll')).toBe(true);

      // Simulate mouse moving within sidebar (enter again)
      await sidebar.trigger('mouseenter');
      expect(document.body.classList.contains('stop-scroll')).toBe(true);
    });

    it('Removes stop-scroll class when component is destroyed', async () => {
      const wrapper = getWrapper({
        isFeatureFlagEnabled: true,
        isUIAVendor: false,
      });

      const sidebar = wrapper.find(
        '[data-testid="conditions-sidebar-wrapper"]'
      );

      await sidebar.trigger('mouseenter');
      expect(document.body.classList.contains('stop-scroll')).toBe(true);

      wrapper.unmount();

      expect(document.body.classList.contains('stop-scroll')).toBe(false);
    });

    it('Works correctly for UIA vendor with new feature flag enabled', async () => {
      const wrapper = getWrapper({
        isFeatureFlagEnabled: true,
        isUIAVendor: true,
      });

      expect(document.body.classList.contains('stop-scroll')).toBe(false);

      const sidebar = wrapper.find(
        '[data-testid="conditions-sidebar-wrapper"]'
      );
      expect(sidebar.exists()).toBe(true);

      await sidebar.trigger('mouseenter');
      expect(document.body.classList.contains('stop-scroll')).toBe(true);

      await sidebar.trigger('mouseleave');
      expect(document.body.classList.contains('stop-scroll')).toBe(false);
    });
  });
});
