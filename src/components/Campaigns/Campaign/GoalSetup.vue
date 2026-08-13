<template>
  <div
    :class="{
      card: true,
      'card-new': true,
    }"
  >
    <div class="card-body" ref="goalCard">
      <div class="title">
        <div>
          {{ title }}
        </div>
      </div>
      <div class="goal" v-if="use_goals === null && !exitRulesList.length">
        Using goals can help you make sure you are not sending emails
        encouraging your customers to do something they may have already done.
        <div class="buttons">
          <button
            data-test-button-yes
            class="xpl-button xpl-button--secondary"
            @click.stop="toggleWithGoal(true, $event)"
          >
            Yes
          </button>
          <button
            class="xpl-button xpl-button--secondary"
            @click.stop="toggleWithGoal(false, $event)"
          >
            No
          </button>
        </div>
      </div>

      <div
        v-if="
          use_goals === false || (!exitRulesList.length && use_goals !== null)
        "
        class="goal-new"
        data-testid="goal-setup"
      >
        {{ noChosenText }}
      </div>
      <div
        class="goal-setup goal-container goal-setup-new"
        v-for="goal in exitRulesList"
        :key="goal.id"
      >
        <div class="goal-wrapper">
          <div class="goal-name">
            <div>
              <div>
                <div
                  v-if="!edit_goal_name"
                  class="goal-name-wrapper"
                  @mouseover="showEditGoalIcon(true, goal)"
                  @mouseleave="showEditGoalIcon(false, goal)"
                >
                  <div data-test-goal-name @click.stop="editMode(goal)">
                    {{ goal.name }}
                  </div>
                  <div
                    @click.stop="editMode(goal)"
                    v-if="show_edit_icon && currentGoal?.id === goal.id"
                  >
                    <ApolloIcon icon="pen-2" :size="16" />
                  </div>
                </div>
                <xpl-input
                  v-else-if="edit_goal_name && currentGoal?.id === goal.id"
                  data-test-goal-name-edit
                  :value="goal.name"
                  placeholder="Goal Name"
                  @keyup.enter="editGoalName"
                  @focusout="editGoalName"
                />
                <div v-else>
                  {{ goal.name }}
                </div>
              </div>
            </div>

            <div>
              <div class="dropdown-wrapper">
                <span class="more-btn bb-inline-block">
                  <ApolloButton
                    v-if="showDropdownButton"
                    variant="secondary"
                    size="sm"
                    data-test-options-button
                    @click="showDropdown(goal)"
                  >
                    <xpl-icon icon="kebab-horizontal"></xpl-icon> </ApolloButton
                ></span>
                <xpl-dropdown
                  v-if="is_dropdown_open && currentGoal?.id === goal.id"
                  open
                  v-click-away="hideDropdown"
                >
                  <xpl-dropdown-option
                    label="Edit Rules"
                    slot="options"
                    data-test-dropdown-edit
                    @click="editGoal(goal.id)"
                  ></xpl-dropdown-option>
                  <xpl-dropdown-option
                    data-test-dropdown-delete
                    label="Delete"
                    slot="options"
                    @click="removeGoal(goal.id)"
                  ></xpl-dropdown-option>
                </xpl-dropdown>
              </div>
            </div>
          </div>
          <EnrollmentEnglish
            v-if="goal.rule && goal.rule.length && goal.rule[0].condition.quick"
            :rule="goal.rule[0]"
          />
          <div
            style="position: relative"
            v-if="
              goal.rule && goal.rule.length && !goal.rule[0].condition.quick
            "
          >
            <div style="margin-bottom: 1rem">
              Any contacts when they meet the following rule:
            </div>
            <RuleEnglishHybrid :rule="goal.rule" :enrollment="false" />
          </div>
        </div>
      </div>
      <div
        :class="{
          'add-padding': exitRulesList.length > 0,
        }"
      >
        <ApolloButton
          variant="secondary"
          @click.stop="addRule"
          v-if="Boolean(enrollmentRuleComplete)"
        >
          {{ addButtonLabel }}
        </ApolloButton>
        <ApolloTooltip
          v-else
          :text="'Entry criteria must exist to add exit criteria'"
          position="top-middle"
        >
          <ApolloButton
            variant="secondary"
            :disabled="!Boolean(enrollmentRuleComplete)"
          >
            {{ addButtonLabel }}
          </ApolloButton>
        </ApolloTooltip>
      </div>
      <div
        class="selected-options"
        v-if="
          (selectedOption && !currentGoal) ||
          (edit && currentGoal && selectedOption)
        "
      >
        <div
          class="btn-back"
          @click.prevent="
            selectedOption = null;
            currentGoal.rule = null;
          "
        >
          <ApolloIcon icon="chevron-left" />
          Back to options
        </div>
        <Purchase
          v-if="selectedOption === '5c48a13c-ac7f-4873-9d23-cba7b05f206e'"
          :uuid="selectedOption"
          :rule="currentGoal.rule"
          :goal="true"
        />
        <Membership
          v-if="selectedOption === 'd323c020-0569-4f1e-ab1d-f56672d66610'"
          :uuid="selectedOption"
          :rule="currentGoal.rule"
          :goal="true"
        />
        <FirstVisit
          v-if="selectedOption === 'af62480f-6da6-4519-9d24-de4996a30d98'"
          :uuid="selectedOption"
          :rule="currentGoal.rule"
          :goal="true"
        />
      </div>
    </div>
    <ConditionsSidebarHybrid
      v-if="conditions_sidebar"
      :contact_list="currentGoal"
      :enrollment="false"
      :goalList="true"
    />
  </div>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';
import ConditionsSidebarHybrid from '../../Contacts/ContactLists/Conditions/ConditionsSidebarHybrid.vue';
import RuleEnglishHybrid from '../../Contacts/ContactLists/Conditions/RuleEnglishHybrid.vue';
import EnrollmentEnglish from './EnrollmentEnglish.vue';
import FirstVisit from './Quick/FirstVisit.vue';
import Membership from './Quick/Membership.vue';
import Purchase from './Quick/Purchase.vue';

export default {
  props: [
    'campaignProp',
    'enrollmentRuleComplete',
    'editing_goals',
    'type',
    'title',
    'noChosenText',
    'addButtonText',
    'list',
  ],
  components: {
    ConditionsSidebarHybrid,
    RuleEnglishHybrid,
    Purchase,
    Membership,
    FirstVisit,
    EnrollmentEnglish,
  },
  data() {
    return {
      name_help: false,
      edit: false,
      edit_goal: false,
      conditions_sidebar: false,
      use_goals: null,
      selectedOption: null,
      currentGoal: null,
      advanced_rule: false,
      edit_goal_name: false,
      show_edit_icon: false,
      is_dropdown_open: false,
    };
  },
  mounted() {
    EventBus.$on('contact_list.conditions_sidebar.close', () => {
      this.conditions_sidebar = false;
      this.selectedOption = null;
      this.edit = true;
      this.advanced_rule = true;
    });

    EventBus.$on('condition.commit', (payload) => {
      if (payload.type && payload.type === 'goal') {
        this.currentGoal.rule = [payload];
        this.saveGoalRule();
      }
    });
  },
  created() {
    this.use_goals = !this.campaign?.no_goals;
    this.edit_goal = this.editing_goals;
  },
  beforeUnmount() {
    EventBus.$off('contact_list.conditions_sidebar.close');
    EventBus.$off('condition.commit');
  },
  methods: {
    hideDropdown() {
      this.is_dropdown_open = false;
    },
    showDropdown(goal) {
      this.is_dropdown_open = true;
      this.currentGoal = goal;
    },
    openSidebar() {
      this.conditions_sidebar = true;
    },
    async handleCommand({ type, goal }) {
      if (type === 'editGoal') {
        this.editGoal(goal.id);
      }
      if (type === 'removeGoal') {
        this.removeGoal(goal.id);
      }
    },
    toggleHelp() {
      this.name_help = !this.name_help;
    },
    selectQuickOption(option) {
      this.selectedOption = option;
    },
    saveGoalRule() {
      const payload = {
        contact_list_id: this.currentGoal.id,
        rule: JSON.stringify(this.currentGoal.rule),
      };

      api
        .saveSmartRule(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.selectedOption = null;
          this.currentGoal = null;
          EventBus.$emit('campaign.goal.setup');
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    scrollToTop() {
      const element = this.$refs.goalCard;
      const offset = 120; // Scroll 120px above

      if (element) {
        const top =
          element.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    },
    showEditGoalIcon(show, goal) {
      this.show_edit_icon = show;

      if (show) {
        this.currentGoal = goal;
      } else {
        this.currentGoal = null;
      }
    },
    editGoal(contactListId) {
      if (this.exitRulesList.length) {
        this.edit = true;
        this.currentGoal = this.exitRulesList.find(
          (g) => g.id === contactListId
        );

        this.openSidebar();

        if (
          this.currentGoal.rule &&
          this.currentGoal.rule.length &&
          this.currentGoal.rule?.[0]?.condition?.quick
        ) {
          this.selectedOption = this.currentGoal.rule[0].condition.uuid;
        }

        if (!this.currentGoal.rule?.[0]?.condition?.quick) {
          this.advanced_rule = true;
        }
      }
    },
    removeGoal(contactListId) {
      this.is_dropdown_open = false;
      this.currentGoal = null;
      // eslint-disable-next-line
      if (
        !confirm(
          'Are you sure you want to remove this goal? This is irreversible.'
        )
      ) {
        return;
      }

      const action = 'delete_goal';

      const payload = {
        action,
        contact_list_id: contactListId,
      };

      api
        .deleteGoalCampaign(this.campaign.id, payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.campaign = response.campaign;
          this.edit = true;
          this.selectedOption = null;
          this.currentGoal = null;
          this.advanced_rule = false;
          EventBus.$emit('goals.update');
          if (!response.campaign.goals?.length) {
            api.updateCampaign(this.campaign.id, { no_goals: true });
          }
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    editMode(goal) {
      this.currentGoal = goal;
      this.edit_goal_name = true;
    },
    editGoalName(e) {
      if (this.currentGoal) {
        const payload = {
          name: e.target.value,
        };

        api
          .updateContactList(this.currentGoal.id, payload)
          .then(() => {
            this.$message({ type: 'success', message: 'Name updated' });
            this.edit_goal_name = false;
            EventBus.$emit('goal_name.updated', {
              type: this.type,
              id: this.currentGoal.id,
              name: e.target.value,
            });
            this.currentGoal = null;
          })
          .catch((err) => {
            this.$message({ type: 'error', message: err });
          });
      }
    },
    toggleWithGoal(toggle, event) {
      const target = event.target || event.srcElement;
      target.disabled = true;

      const payload = {
        no_goals: !toggle,
      };

      api
        .updateCampaign(this.campaign.id, payload)
        .then(() => {
          target.disabled = false;
          this.campaign.no_goals = !this.campaign.no_goals;

          if (toggle) {
            this.newGoal();
          } else {
            this.use_goals = toggle;
          }
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
          target.disabled = false;
        });
    },
    newGoal() {
      api
        .addNewGoalCampaign(this.campaign.id, {
          action: 'new_goal',
          is_alternative_exit: this.type === 'alternativeExit',
        })
        .then((response) => {
          this.edit = true;
          this.edit_goal = true;
          this.campaign = response.campaign;

          this.currentGoal =
            this.campaign.goals[this.campaign.goals.length - 1];

          this.selectedOption = null;

          this.conditions_sidebar = true;
          EventBus.$emit('goals.update');
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    addRule() {
      api.updateCampaign(this.campaign.id, { no_goals: false }).then(() => {
        this.newGoal();
      });
    },
  },
  computed: {
    isNewCustomSegmentEnabled() {
      return this.$store.getters.featureFlags.newCustomAutomationSegment;
    },
    showDropdownButton() {
      if (
        !this.campaign.sync_type ||
        this.campaign.sync_type === 'standard' ||
        this.campaign.sync_type === 'rules_only'
      )
        return true;
      if (this.$store.state.user.is_hq_admin || this.$store.state.user.is_super)
        return true;
      return false;
    },
    campaign: {
      get: function () {
        return this.campaignProp;
      },
      set: function (newVal) {
        this.campaign.goals = newVal.goals;
        this.campaign.alternative_exit = newVal.alternative_exit;
      },
    },
    hideButtons() {
      if (this.$store.state.user.is_hq_admin || this.$store.getters.isStaff) {
        return false;
      }

      if (this.campaign.sync_type && this.campaign.sync_type === 'sync_lock') {
        return true;
      }

      if (
        this.campaign.sync_type &&
        this.campaign.sync_type === 'sync_unlock'
      ) {
        return true;
      }

      return false;
    },
    goalComplete() {
      if (this.use_goals === false) {
        return true;
      }

      if (this.exitRulesList.length && !this.edit) {
        return true;
      }

      return false;
    },
    goalPending() {
      if (this.goalComplete) {
        return false;
      }

      return true;
    },
    exitRulesList() {
      return this.list || [];
    },
    hasRules() {
      return (
        this.exitRulesList.length &&
        this.exitRulesList[0].rule &&
        this.exitRulesList[0].rule.length
      );
    },
    addButtonLabel() {
      return `Add ${this.hasRules ? 'Another' : ''} ${this.addButtonText}`.trim();
    },
  },
};
</script>
<style lang="scss" scoped>
.conditions-container .see-more {
  padding-left: 0 !important;
}
.conditions-container .see-more-inner {
  background-color: #f6fafc !important;
}

.conditions-container .gradient {
  background: linear-gradient(
    rgba(246, 250, 252, 0),
    rgba(246, 250, 252, 1)
  ) !important;
}
.card {
  margin-top: 1.5rem;
}
.card-new {
  background-color: #f3f8fc;
  border-radius: 0;
  border: none;
}

.inactive,
.inactive .title,
.inactive .goal-name {
  pointer-events: none;
  background-color: var(--xpl-color-gray-400) !important;
  color: #8b9bac !important;
}

.goal-name input {
  outline: none;
  border: none;
  border-radius: 0;
  padding: 0;
  padding-bottom: 0.25rem;
  font-size: 1rem;
  font-weight: 700;
  color: var(--xpl-color-secondary-lm);
  min-width: 20rem;
  border-bottom: 1px dashed var(--xpl-color-secondary-lm);
}

.inactive .step-number,
.inactive .icon * {
  background-color: #cdd7e2 !important;
  border-color: #cdd7e2 !important;
  color: white !important;
}

.inactive .goal,
.inactive .btn-bb-learn-more {
  opacity: 0.46;
}

.inactive button {
  display: none;
}

.title {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 700;
  color: #1d364b;
  line-height: 1.5rem;
  margin-bottom: 0.25rem;
}

.title > div {
  display: flex;
  align-items: center;
  width: 100%;
}

.step-number {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 99rem;
  background-color: var(--xpl-color-secondary-lm);
  margin-right: 1rem;
  color: white;
  font-size: 0.75rem;
}

.step-number {
  .number {
    width: 1.5rem;
    height: 1.5rem;
  }
}

.step-number.complete {
  background-color: white;
  border: 2px solid var(--xpl-color-secondary-lm);
  color: var(--xpl-color-secondary-lm);
}

.step-number.hide {
  display: none;
}

.goal {
  padding-left: 2.5rem;
  margin-top: 0.75rem;
  font-size: 0.875rem;
  color: #617080;
  max-width: 44.25rem;
  line-height: 1.43;
  margin-bottom: 1.75rem;
}

.goal-new {
  font-size: 0.875rem;
  color: #617080;
  max-width: 44.25rem;
  line-height: 1.43;
  margin-bottom: 1.75rem;
}

.goal-setup {
  padding-left: 2.5rem;
  margin-top: 1.5rem;
  font-size: 0.875rem;
  color: #617080;
  line-height: 1.43;
}

.goal-setup-new {
  padding-left: 0;
}

.goal .buttons {
  margin-top: 1rem;
  display: flex;
  align-items: center;
  justify-content: flex-start;
}

.goal .buttons button {
  min-width: 5rem;
}

.goal .buttons button:first-child {
  margin-right: 0.75rem;
}

.help {
  display: flex;
  align-items: center;
  justify-content: center;
}

.quick-options:last-child {
  margin-top: 1.5rem;
}

.quick-options .title {
  text-transform: uppercase;
  color: #afbcca;
  font-size: 0.625rem;
}

.quick-options .options .option {
  width: 100%;
  display: flex;
  border: 1px solid var(--xpl-color-gray-400);
  border-radius: 6px;
  background-color: #ffffff;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
  padding-left: 0.675rem;
  padding-right: 0.675rem;
}

.quick-options .options .option {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  font-size: 0.875rem;
  color: #1d364b;
  transition: all 300ms ease-in-out;
  margin-bottom: 0.5rem;
}

.quick-options .options .option:hover {
  cursor: pointer;
  border: 1px solid var(--xpl-color-secondary-lm);
  // box-shadow: 0 2px 4px 0 var(--xpl-color-gray-400);
}

.quick-options .options .option .icon {
  width: 2.25rem;
  height: 2.25rem;
  flex-grow: 0;
  flex-shrink: 0;
  margin-right: 0.5rem;
  border-radius: 6px;
  background-color: #eff6fd;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 300ms ease-in-out;
}

.quick-options .options .option:hover .icon {
  background-color: var(--xpl-color-secondary-bg-lm);
}

.quick-options .options .option .icon img {
  width: 1rem;
  max-width: 1rem;
}

.quick-options .options .option .name {
  display: flex;
  justify-content: flex-start;
  align-items: center;
  font-size: 0.875rem;
  color: rgba(29, 54, 75, 0.55);
}

.quick-options .options .option .name .header {
  color: rgb(29, 54, 75);
  font-weight: bold;
  margin-right: 1rem;
}

.goal-settings {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.goal-setup label {
  font-size: 0.875rem;
  font-weight: 700;
  color: #1d364b;
  margin-top: 1rem;
}

.selected-options .btn-back {
  display: inline-flex;
  align-items: center;
  cursor: pointer;
  color: rgb(105, 139, 156);
  font-size: 0.75rem;
  margin-bottom: 1.5rem;
}

.goal-name {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 1rem;
  font-weight: 700;
  color: #6923f4;
  margin-bottom: 0.75rem;
}

.goal-name label {
  margin: 0;
  margin-bottom: 0.25rem;
  cursor: pointer;
}

.goal-add {
  margin-top: 2rem;
  margin-bottom: 1.5rem;
}

.goal-add .xpl-button:first-child {
  margin-right: 1rem;
}

.options-container {
  padding-top: 1rem;
  padding-bottom: 1rem;
  padding-left: 1.5rem;
  padding-right: 1.5rem;
  border-radius: 6px;
  background-color: rgba(235, 244, 250, 0.51);
  box-shadow: inset 0 3px 15px 0 rgba(139, 155, 172, 0.13);
}

.selected-options {
  margin-left: 2.5rem;
  padding-top: 1rem;
  padding-bottom: 1rem;
  padding-left: 1.5rem;
  padding-right: 1.5rem;
  border-radius: 6px;
  background-color: rgba(235, 244, 250, 0.51);
  box-shadow: inset 0 3px 15px 0 rgba(139, 155, 172, 0.13);
}

.btn-remove {
  border-radius: 64px;
  margin-left: 8px;
}

.options-block {
  margin-left: auto;
}

.more-btn {
  padding: 11px;
}

.goal-wrapper {
  background-color: white;
  padding: 1rem;
  box-shadow: 0px 4px 4px 0px #00000040;
}

.goal-name-wrapper {
  cursor: default;
  display: flex;
  align-items: center;
  span {
    margin-left: 1rem;
    cursor: pointer;
  }
}

.add-padding {
  padding-top: 1.75rem;
}

xpl-dropdown {
  width: 240px;
  right: 0;
  top: 50px;
}

xpl-dropdown-option {
  font-weight: 400;
}

.dropdown-wrapper {
  position: relative;
}
</style>
