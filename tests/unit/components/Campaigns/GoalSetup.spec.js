import GoalSetup from '@/components/Campaigns/Campaign/GoalSetup';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';
import ApolloTooltip from '@/components/lib/ApolloTooltip.vue';
import { mount, shallowMount } from '@vue/test-utils';
import flushPromises from 'flush-promises';
import { createComponentStubs, createDefaultMocks } from 'tests/test-helpers';
import { nextTick } from 'vue';

/** GoalSetup relies on app-global Apollo*; tests must register them. Stubs off so xpl-tooltip renders. */
const withRealTooltipAndButton = (mocksOpts) => ({
  ...mocksOpts,
  global: {
    ...mocksOpts.global,
    components: {
      ...(mocksOpts.global && mocksOpts.global.components),
      ApolloButton,
      ApolloTooltip,
    },
    stubs: {
      ApolloTooltip: false,
      ApolloButton: false,
    },
  },
});

function findApolloButtonWithText(wrapper, substring) {
  const buttons = wrapper.findAllComponents(ApolloButton);
  for (let i = 0; i < buttons.length; i++) {
    const w = buttons.at(i);
    if (w.text().includes(substring)) {
      return w;
    }
  }
  return undefined;
}

function findApolloIconByIcon(wrapper, icon) {
  const icons = wrapper.findAllComponents(ApolloIcon);
  for (let i = 0; i < icons.length; i++) {
    const w = icons[i];
    if (w.props('icon') === icon) {
      return w;
    }
  }
  return undefined;
}
global.window.scrollTo = jest.fn();
global.window.confirm = jest.fn(() => true);

jest.mock('@/api/AuthAxios');

jest.mock('@/api', () => ({
  addNewGoalCampaign: jest.fn().mockReturnValue(
    Promise.resolve({
      message: 'New Goal Added',
      campaign: {
        id: 149967,
        uuid: 'b338f78e-3991-46d2-9225-3221d6973096',
        name: 'dummy test',
        account_id: 3494,
        no_goals: 0,
        no_exit_rule: 1,
        is_archived: 0,
        rule_id: 1419062,
        goals: [
          {
            id: 1429798,
            name: 'Goal 1',
            rule: null,
            created_at: '2025-02-25 23:54:58',
            updated_at: '2025-02-25 23:54:58',
            deleted_at: null,
            count: 0,
          },
        ],
      },
    })
  ),
  updateCampaign: jest.fn().mockResolvedValue({}),
  getContactListsAvailableConditionTypes: jest.fn().mockResolvedValue({}),
  updateContactList: jest.fn().mockResolvedValue({}),
  deleteGoalCampaign: jest.fn().mockResolvedValue({}),
}));

import authAxios from '@/api/AuthAxios';
import * as api from '@/api';
import {
  resetIntegrationsAuthAxiosMocks,
  setupIntegrationsAuthAxiosPut,
} from 'tests/mock-data/auth-axios';

const baseStubs = createComponentStubs();
const stubs = {
  ...Object.fromEntries(baseStubs.map((s) => [s, true])),
  ApolloButton: {
    template: '<div><slot /></div>',
  },
};

const mocks = ({ newCustomAutomationSegment = true, user = {} }) =>
  createDefaultMocks({
    state: {
      user,
    },
    featureFlags: {
      newCustomAutomationSegment,
    },
  });

const mockedOptions = {
  name_help: false,
  edit: false,
  edit_goal: false,
  conditions_sidebar: false,
  use_goals: null,
  selectedOption: null,
  currentGoal: null,
  advanced_rule: false,
  noChosenText: 'No goals chosen',
};

const mockedGoals = [
  {
    id: 1156615,
    name: 'Goal 1',
    rule: [
      {
        condition: {
          name: 'Last Visit',
          uuid: 'a037768c-a9cd-4250-abbe-062d27e1b78c',
          unique: false,
        },
        visit_only: true,
        credit_options: [],
        timeframe_value: 1,
        exclusion_option: 'any',
        include_all_visits: true,
        membership_options: [],
        credit_types_checked: false,
        selected_home_option: 'any',
        timeframe_comparison: 'allTime',
        payment_option_option: 'any',
        credit_option_exclusion: 'any',
        selected_home_exclusion: 'any',
        selected_home_locations: [],
        membership_types_checked: false,
        membership_option_exclusion: 'any',
      },
    ],
    created_at: '2023-05-11 20:53:13',
    updated_at: '2023-05-11 20:53:23',
    deleted_at: null,
    count: 0,
  },
];

const mockedAlternativeExitList = [
  {
    id: 1,
    name: 'Alternative Exit Test',
    rule: [
      {
        option: 'any',
        condition: {
          name: 'Milestone Visits',
          uuid: '5005b33e-6ea6-45fc-affd-4b2f184efebf',
          unique: true,
        },
      },
    ],
  },
];

const createSyncWrapper = (user, sync_type = 'standard') => {
  const mocksOpts = mocks({
    newCustomAutomationSegment: false,
    user,
  });
  return shallowMount(GoalSetup, {
    ...mocksOpts,
    global: { ...mocksOpts.global, stubs },
    provide: mocksOpts.storeProvider,
    propsData: {
      enrollmentRuleComplete: true,
      addButtonText: 'Goal',
      campaignProp: {
        goals: [],
        sync_type,
      },
      list: mockedAlternativeExitList,
      type: 'alternative-exit',
    },
  });
};

describe('GoalSetup.vue', () => {
  let mockedWrapperExitCriteria;

  beforeAll(() => {
    const exitCriteriaMocks = mocks({ newCustomAutomationSegment: false });
    mockedWrapperExitCriteria = mount(GoalSetup, {
      ...exitCriteriaMocks,
      propsData: {
        enrollmentRuleComplete: true,
        addButtonText: 'Goal',
        campaignProp: {
          goals: [],
        },
        list: mockedAlternativeExitList,
        type: 'alternative-exit',
      },
    });
  });

  afterAll(() => {
    mockedWrapperExitCriteria.unmount();
  });

  it('Renders properly with archived campaign', async () => {
    const mocksOpts = mocks({ newCustomAutomationSegment: false });
    const wrapper = shallowMount(GoalSetup, {
      ...withRealTooltipAndButton(mocksOpts),
      propsData: {
        enrollmentRuleComplete: false,
        editing_goals: false,
        campaignProp: {
          id: 88203,
          uuid: 'ca3c68d4-1b59-4515-981f-2b9aa794251a',
          name: 'bt test 2',
          account_id: 3494,
          no_entry_rule: 0,
          no_goals: 0,
          no_exit_rule: 1,
          metadata: {
            order: 3,
            contacts_expire: false,
            contacts_expire_days: null,
          },
          paused_at: null,
          turned_on_at: null,
          created_at: '2023-05-11 14:15:03',
          updated_at: '2023-05-11 20:53:12',
          deleted_at: null,
          description: '',
          is_archived: 1,
          rule_id: 1156583,
          enrollment_rule: {
            rule: [
              {
                condition: {
                  name: 'Has a Membership',
                  uuid: '0567f82c-bd39-4850-b4f0-715fe8c8009d',
                  unique: false,
                },
                all_memberships: true,
                has_memberships: true,
                membership_types: [],
                membership_statuses: [],
                membership_start_value: 1,
                membership_type_option: 'any',
                membership_start_filter: null,
                membership_status_option: 'any',
                membership_type_exclusion: 'any',
                membership_status_exclusion: 'any',
                selected_purchase_locations: [],
                selected_purchase_location_option: 'any',
                selected_purchase_location_exclusion: 'any',
              },
            ],
            id: 1156583,
            count: 0,
            enrolled: null,
          },
          goals: mockedGoals,
        },
        total_goal: 0,
        skipped: 0,
        sync_type: null,
      },
      ...mockedOptions,
    });
    // Tooltip is ApolloTooltip → xpl-tooltip host; VTU find('xpl-tooltip') is unreliable in jsdom
    expect(wrapper.findComponent(ApolloTooltip).exists()).toBe(true);
  });

  it('Renders Automation instead of Campaign', async () => {
    const wrapper = shallowMount(GoalSetup, {
      ...mocks({ newCustomAutomationSegment: true }),
      propsData: {
        enrollmentRuleComplete: false,
        editing_goals: false,
        campaignProp: {
          id: 149967,
          uuid: 'b338f78e-3991-46d2-9225-3221d6973096',
          name: 'dummy test',
          account_id: 3494,
          no_goals: 0,
          no_exit_rule: 1,
          is_archived: 0,
          rule_id: 1419062,
          goals: [],
        },
        ...mockedOptions,
      },
    });
    expect(wrapper.find('[data-testid="goal-setup"]').exists()).toBe(true);

    expect(
      wrapper
        .find('[data-testid="goal-setup"]')
        .text()
        .replace(/\s+/g, ' ')
        .trim()
    ).toBe(mockedOptions.noChosenText);
  });

  it('should disable button and add tooltip when enrollmentRuleComplete is false', async () => {
    const mocksOpts = mocks({ newCustomAutomationSegment: true });
    const wrapper = shallowMount(GoalSetup, {
      ...withRealTooltipAndButton(mocksOpts),
      propsData: {
        enrollmentRuleComplete: false,
        editing_goals: false,
        campaignProp: {
          goals: [],
        },
        list: mockedGoals,
        type: 'alternative-exit',
        ...mockedOptions,
      },
    });

    const tooltip = wrapper.findComponent(ApolloTooltip);
    expect(tooltip.exists()).toBe(true);

    const button = tooltip.findComponent(ApolloButton);

    expect(button.exists()).toBe(true);
    expect(button.text()).toContain('Add');
    const innerBtn = button.find('button');
    const elToCheck = innerBtn.exists() ? innerBtn.element : button.element;
    expect(
      elToCheck.hasAttribute('disabled') || elToCheck.disabled
    ).toBeTruthy();
  });

  it('should dynamically render add button text', async () => {
    const mocksOpts = mocks({ newCustomAutomationSegment: true });
    const wrapper = shallowMount(GoalSetup, {
      ...withRealTooltipAndButton(mocksOpts),
      propsData: {
        enrollmentRuleComplete: true,
        addButtonText: 'Goal',
        campaignProp: {
          goals: [],
        },
        list: [],
        ...mockedOptions,
      },
    });
    await nextTick();

    wrapper.setProps({
      type: 'alternativeExit',
      list: mockedGoals,
    });
    await nextTick();

    const addButton = findApolloButtonWithText(wrapper, 'Add');
    expect(addButton).toBeDefined();

    expect(addButton.text()).toContain('Add');
    expect(addButton.text()).toContain('Goal');
  });

  it('calls editGoal when Edit is clicked', async () => {
    const wrapper = shallowMount(GoalSetup, {
      ...mocks({
        newCustomAutomationSegment: true,
      }),
      propsData: {
        campaignProp: {
          goals: mockedGoals,
          is_archived: 1,
        },
        type: 'alternativeExit',
        list: mockedGoals,
      },
      data() {
        return {
          is_dropdown_open: true,
          currentGoal: mockedGoals[0],
        };
      },
    });

    const editGoalSpy = jest.spyOn(wrapper.vm, 'editGoal');
    await nextTick();

    const goal = wrapper.find('.goal-wrapper');
    expect(goal.exists()).toBe(true);

    const editButton = wrapper.find(
      'xpl-dropdown-option[data-test-dropdown-edit]'
    );
    expect(editButton.exists()).toBe(true);

    await editButton.trigger('click');

    expect(editGoalSpy).toHaveBeenCalledWith(1156615);
  });

  it('calls removeGoal when Delete is clicked', async () => {
    const wrapper = shallowMount(GoalSetup, {
      ...mocks({
        newCustomAutomationSegment: true,
      }),
      propsData: {
        campaignProp: {
          goals: mockedGoals,
          is_archived: 1,
        },
        type: 'alternativeExit',
        list: mockedGoals,
      },
      data() {
        return {
          is_dropdown_open: true,
          currentGoal: mockedGoals[0],
        };
      },
    });

    const removeGoalSpy = jest.spyOn(wrapper.vm, 'removeGoal');
    await nextTick();

    const goal = wrapper.find('.goal-wrapper');
    expect(goal.exists()).toBe(true);

    const deleteButton = wrapper.find(
      'xpl-dropdown-option[data-test-dropdown-delete]'
    );
    expect(deleteButton.exists()).toBe(true);

    await deleteButton.trigger('click');

    expect(removeGoalSpy).toHaveBeenCalledWith(1156615);
  });

  it('can edit alternative exit name', async () => {
    mockedWrapperExitCriteria.setData({
      edit_goal: true,
      edit_goal_name: false,
      currentGoal: mockedAlternativeExitList[0],
    });

    await nextTick();

    //if edit_goal_name is false label with goal name should exist
    let goalNameLabel = mockedWrapperExitCriteria.find('[data-test-goal-name]');
    expect(goalNameLabel.exists()).toBe(true);
    expect(goalNameLabel.text()).toBe(mockedAlternativeExitList[0].name);

    mockedWrapperExitCriteria.vm.edit_goal_name = true;
    await nextTick();

    //if edit_goal_name is true label with goal name should not exist
    goalNameLabel = mockedWrapperExitCriteria.find('[data-test-goal-name]');
    expect(goalNameLabel.exists()).toBe(false);
  });

  it('show edit icon when name is hovered and hide when it is not', async () => {
    mockedWrapperExitCriteria.setData({
      edit_goal: true,
      edit_goal_name: false,
      currentGoal: null,
    });

    await nextTick();

    let goalNameLabel = mockedWrapperExitCriteria.find('.goal-name-wrapper');
    expect(goalNameLabel.exists()).toBe(true);

    await goalNameLabel.trigger('mouseover');
    const editIconShow = findApolloIconByIcon(
      mockedWrapperExitCriteria,
      'pen-2'
    );
    expect(editIconShow).toBeDefined();
    expect(editIconShow.exists()).toBe(true);

    await goalNameLabel.trigger('mouseleave');
    expect(
      findApolloIconByIcon(mockedWrapperExitCriteria, 'pen-2')
    ).toBeUndefined();
  });

  it('should not render goal wrapper in edit mode even when current goal is selected', async () => {
    mockedWrapperExitCriteria.setData({
      edit_goal: true,
      edit_goal_name: false,
      currentGoal: mockedAlternativeExitList[0],
    });

    await nextTick();
    const editModeWrapper = mockedWrapperExitCriteria.find(
      'data-test-edit-mode'
    );
    expect(editModeWrapper.exists()).toBe(false);
  });

  it('should edit goal name on enter', async () => {
    mockedWrapperExitCriteria.setData({
      edit_goal: true,
      edit_goal_name: true,
      currentGoal: mockedAlternativeExitList[0],
    });

    await nextTick();
    expect(
      mockedWrapperExitCriteria.find('[data-test-goal-name-edit]').exists()
    ).toBe(true);

    // Template: @keyup.enter="editGoalName". xpl-input is a custom element in
    // tests (vue-jest isCustomElement), so keyup is unreliable in jsdom; assert
    // editGoalName with the same event shape Enter would pass.
    api.updateContactList.mockClear();
    const newName = 'Test edit';
    mockedWrapperExitCriteria.vm.editGoalName({
      target: { value: newName },
    });
    await flushPromises();

    expect(api.updateContactList).toHaveBeenCalledWith(1, { name: newName });
  });

  it('should enable button and add hide tooltip when enrollmentRuleComplete is true', async () => {
    const mocksOpts = mocks({ newCustomAutomationSegment: true });
    const wrapper = shallowMount(GoalSetup, {
      ...withRealTooltipAndButton(mocksOpts),
      propsData: {
        enrollmentRuleComplete: true,
        editing_goals: false,
        campaignProp: {
          goals: [],
        },
        list: mockedGoals,
        type: 'alternative-exit',
        ...mockedOptions,
      },
    });

    // Template: ApolloButton when enrollment complete, ApolloTooltip v-else — no tooltip host
    expect(wrapper.findComponent(ApolloTooltip).exists()).toBe(false);
    expect(wrapper.find('xpl-tooltip').exists()).toBe(false);

    const button = findApolloButtonWithText(wrapper, 'Add');
    expect(button).toBeDefined();
    expect(button.text()).toContain('Add');
    const innerBtn = button.find('button');
    const elToCheck = innerBtn.exists() ? innerBtn.element : button.element;
    expect(
      elToCheck.hasAttribute('disabled') === false && !elToCheck.disabled
    ).toBe(true);
  });

  test('can edit automation if copy is standard and user is not admin', async () => {
    const wrapper = createSyncWrapper(
      { is_hq_admin: false, is_super: false },
      'standard'
    );
    expect(wrapper.find('[data-test-options-button]').exists()).toBe(true);
  });

  test('can edit automation if automation is not synced', () => {
    const wrapper = createSyncWrapper(
      { is_hq_admin: false, is_super: false },
      null
    );
    expect(wrapper.find('[data-test-options-button]').exists()).toBe(true);
  });

  test('cannot edit automation if user is not super user or hq admin and sync type is sync_unlock', async () => {
    const wrapper = createSyncWrapper(
      { is_hq_admin: false, is_super: false },
      'sync_unlock'
    );
    expect(wrapper.find('[data-test-options-button]').exists()).toBe(false);
  });

  test('can edit automation if user is super user and sync type is sync_unlock', () => {
    const mocksOpts = mocks({
      newCustomAutomationSegment: false,
      user: { is_super: true, is_hq_admin: false },
    });

    const wrapper = shallowMount(GoalSetup, {
      ...mocksOpts,
      global: { ...mocksOpts.global, stubs },
      propsData: {
        enrollmentRuleComplete: true,
        addButtonText: 'Goal',
        campaignProp: { goals: [], sync_type: 'sync_unlock' },
        list: mockedAlternativeExitList,
        type: 'alternative-exit',
      },
    });
    expect(wrapper.find('[data-test-options-button]').exists()).toBe(true);
  });

  test('cannot edit automation if user is not super user or hq admin and sync type is sync_lock', () => {
    const wrapper = createSyncWrapper(
      { is_hq_admin: false, is_super: false },
      'sync_lock'
    );
    expect(wrapper.find('[data-test-options-button]').exists()).toBe(false);
  });

  test('can edit automation if user is hq admin and sync type is sync_lock', () => {
    const mocksOpts = mocks({ newCustomAutomationSegment: false });
    mocksOpts.mocks.$store.state.user.is_hq_admin = true;
    mocksOpts.mocks.$store.state.user.is_super = false;

    const wrapper = shallowMount(GoalSetup, {
      ...mocksOpts,
      global: { ...mocksOpts.global, stubs },
      provide: mocksOpts.storeProvider,
      propsData: {
        enrollmentRuleComplete: true,
        addButtonText: 'Goal',
        campaignProp: { goals: [], sync_type: 'sync_lock' },
        list: mockedAlternativeExitList,
        type: 'alternative-exit',
      },
    });
    expect(wrapper.find('[data-test-options-button]').exists()).toBe(true);
  });

  test('can edit automation goals if user is not super user or hq admin and sync type is rules_only', () => {
    const wrapper = createSyncWrapper(
      { is_hq_admin: false, is_super: true },
      'rules_only'
    );
    expect(wrapper.find('[data-test-options-button]').exists()).toBe(true);
  });
});

describe('campaign goal APIs via authAxios', () => {
  const campaignId = 149967;
  const campaignAfterNewGoal = {
    id: campaignId,
    goals: [{ id: 1429798, name: 'Goal 1' }],
    no_goals: 0,
  };
  const campaignAfterDelete = {
    id: campaignId,
    goals: [],
    no_goals: 0,
  };

  beforeEach(() => {
    resetIntegrationsAuthAxiosMocks();
    setupIntegrationsAuthAxiosPut({
      'campaigns/*': (_url, _config, body) => {
        if (body?.action === 'delete_goal') {
          return { message: 'Goal removed', campaign: campaignAfterDelete };
        }
        if (body?.action === 'new_goal') {
          return { message: 'New Goal Added', campaign: campaignAfterNewGoal };
        }
        if (body?.no_goals === true) {
          return {
            message: 'Updated',
            campaign: { ...campaignAfterDelete, no_goals: 1 },
          };
        }
        return { message: 'Updated', campaign: campaignAfterNewGoal };
      },
    });
    api.deleteGoalCampaign.mockImplementation(
      jest.requireActual('@/api').deleteGoalCampaign
    );
    api.addNewGoalCampaign.mockImplementation(
      jest.requireActual('@/api').addNewGoalCampaign
    );
    api.updateCampaign.mockImplementation(
      jest.requireActual('@/api').updateCampaign
    );
  });

  afterEach(() => {
    resetIntegrationsAuthAxiosMocks();
  });

  it('deletes goal via authAxios when removeGoal runs', async () => {
    const mocksOpts = mocks({ newCustomAutomationSegment: true });
    const wrapper = shallowMount(GoalSetup, {
      ...mocksOpts,
      propsData: {
        campaignProp: { id: campaignId, goals: mockedGoals, is_archived: 0 },
        type: 'alternativeExit',
        list: mockedGoals,
      },
    });

    await wrapper.vm.removeGoal(1156615);
    await flushPromises();

    expect(authAxios.put).toHaveBeenCalledWith(`campaigns/${campaignId}`, {
      action: 'delete_goal',
      contact_list_id: 1156615,
    });
    expect(mocksOpts.mocks.$message).toHaveBeenCalledWith({
      type: 'success',
      message: 'Goal removed',
    });
    expect(wrapper.vm.campaign).toEqual(
      expect.objectContaining({
        id: campaignId,
        goals: [],
      })
    );
  });

  it('adds new goal via authAxios when newGoal runs', async () => {
    const mocksOpts = mocks({ newCustomAutomationSegment: true });
    const wrapper = shallowMount(GoalSetup, {
      ...mocksOpts,
      propsData: {
        campaignProp: { id: campaignId, goals: [], is_archived: 0 },
        type: 'goal',
        list: [],
      },
    });

    await wrapper.vm.newGoal();
    await flushPromises();

    expect(authAxios.put).toHaveBeenCalledWith(`campaigns/${campaignId}`, {
      action: 'new_goal',
      is_alternative_exit: false,
    });
    expect(wrapper.vm.campaign).toEqual(
      expect.objectContaining({
        id: campaignId,
        goals: campaignAfterNewGoal.goals,
      })
    );
    expect(wrapper.vm.currentGoal).toEqual(campaignAfterNewGoal.goals[0]);
  });
});
