<template>
  <transition name="slidy">
    <div
      :key="
        add_condition && !$store.getters.featureFlags.newCustomAutomationSegment
          ? 'selection'
          : 'wrapper'
      "
    >
      <ConditionsSidebarWrapper
        v-if="
          $store.getters.featureFlags.newCustomAutomationSegment ||
          !add_condition
        "
        :onClose="closeSidebar"
        :isLoading="isSaving"
      >
        <ConditionsSelection
          v-if="
            add_condition &&
            $store.getters.featureFlags.newCustomAutomationSegment
          "
          :selectedCondition="selectedCondition"
          :editedRule="editedRule"
        />
        <div
          :class="{
            'conditions-sidebar-body': true,
            old: !$store.getters.featureFlags.newCustomAutomationSegment,
          }"
          v-if="showWrapper"
        >
          <div class="conditions-rule" v-if="contact_list.rule">
            <div v-for="(rule, index) in contact_list.rule" :key="rule.__id">
              <div :class="[rule.confirm ? 'rule confirm' : 'rule']">
                <div class="confirm-header">
                  Are you sure you want to remove this condition?
                  <div class="actions">
                    <button
                      type="button"
                      class="btn-sm xpl-button xpl-button--secondary xpl-button--warning"
                      @click="deleteCondition(index, true)"
                    >
                      Remove
                    </button>
                    <button
                      type="button"
                      class="btn-sm xpl-button xpl-button--secondary"
                      @click="rule.confirm = false"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
                <div class="header" @click="editCondition(rule, index)">
                  <div>
                    <img :src="rule.condition.icon_url" />
                    {{ rule.condition.name }}
                  </div>
                  <div class="remove" @click.stop="deleteCondition(index)">
                    Remove <ApolloIcon icon="trash" :size="16" />
                  </div>
                </div>
                <div
                  v-if="rule && rule.condition"
                  class="body-container"
                  @click="editCondition(rule, index)"
                >
                  <div class="body">
                    <template v-if="isUIACondition(rule.condition)">
                      <template
                        v-for="step in rule.condition.steps"
                        :key="step.__id"
                      >
                        <div v-if="isUIAStepVisibleInSummary(step)">
                          <RuleSummaryRow :step="step" />
                        </div>
                      </template>
                    </template>
                    <BrandBotSummary v-else :condition="rule" />
                  </div>
                </div>
              </div>
              <div class="and-separator">AND</div>
            </div>
          </div>
          <img
            src="https://assets.brandbot.com/public/empty-states/empty-rule.svg"
            class="empty"
            v-if="!contact_list.rule || !contact_list.rule.length"
          />
          <button
            type="button"
            class="xpl-button xpl-button--secondary"
            v-if="!contact_list.rule || !contact_list.rule.length"
            @click="add_condition = true"
          >
            Add a condition
          </button>
          <AddAnotherConditionButton
            v-if="contact_list.rule && contact_list.rule.length"
            :onClick="addCondition"
          />
          <div class="spacer"><hr /></div>
        </div>
        <SidebarFooter
          :save="saveProps"
          :cancel="cancelProps"
          v-if="
            $store.getters.featureFlags.newCustomAutomationSegment &&
            !selectedCondition
          "
        />
        <div
          class="conditions-sidebar-footer old"
          v-if="!$store.getters.featureFlags.newCustomAutomationSegment"
        >
          <button
            type="button"
            class="xpl-button xpl-button--primary"
            @click="saveSmartRule"
          >
            Save Rule
          </button>
          <div class="save-info-text">
            After you hit Save, it can take around 15 minutes for your segment
            to finish building in the background.
          </div>
        </div>
      </ConditionsSidebarWrapper>
      <ConditionsSelection
        v-else
        :selectedCondition="selectedCondition"
        :editedRule="editedRule"
      />
    </div>
  </transition>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import { isUIAStepVisibleInSummary } from '@/api/uia';
import ConditionsSelection from './ConditionsSelection.vue';
import RuleSummaryRow from './Summaries/RuleSummaryRow.vue';
import BrandBotSummary from './Summaries/BrandBotSummary.vue';
import ConditionsSidebarWrapper from '../SidebarComponents/ConditionsSidebarWrapper.vue';
import SidebarFooter from '../SidebarComponents/SidebarFooter.vue';
import { isEqual, isEmpty, xorWith, cloneDeep } from 'lodash';
import AddAnotherConditionButton from '../SidebarComponents/AddAnotherConditionButton.vue';

export default {
  props: ['contact_list_ref', 'campaignItem'],
  data() {
    return {
      add_condition: false,
      contact_list: {},
      rules: [],
      selectedCondition: null,
      editedRule: null,
      editedRuleIndex: null,
      initialRules: [],
      isSaving: false,
    };
  },
  components: {
    BrandBotSummary,
    RuleSummaryRow,
    ConditionsSelection,
    ConditionsSidebarWrapper,
    SidebarFooter,
    AddAnotherConditionButton,
  },
  async mounted() {
    this.contact_list = JSON.parse(JSON.stringify(this.contact_list_ref));
    // this.fetchLocations();
    try {
      this.contact_list.rule = await api.applyTemplateProperties(
        this.contact_list.rule
      );
    } catch (err) {
      this.$message({ type: 'error', message: err });
    }

    this.initialRules = cloneDeep([...(this.contact_list.rule ?? [])]);
    this.add_condition =
      this.$store.getters.featureFlags.newCustomAutomationSegment &&
      (!this.contact_list.rule || !this.contact_list.rule.length);
  },
  computed: {
    hasChanges() {
      if (!this.$store.getters.featureFlags.newCustomAutomationSegment) {
        return false;
      }
      return !isEmpty(
        xorWith(this.contact_list?.rule ?? [], this.initialRules, isEqual)
      );
    },
    saveProps() {
      return {
        label: 'Save Custom Segment',
        disabled: !this.hasChanges,
        isVisible: this.initialRules.length > 0 || this.hasChanges,
        onClick: this.saveSmartRule,
      };
    },
    cancelProps() {
      return {
        onClick:
          this.add_condition && this.hasChanges
            ? this.goBack
            : this.closeSidebar,
        label: this.hasChanges ? 'Cancel' : 'Close',
      };
    },
    showWrapper() {
      return (
        !this.$store.getters.featureFlags.newCustomAutomationSegment ||
        !this.add_condition
      );
    },
  },
  created() {
    EventBus.$on('conditions_selection.pick', (condition) => {
      this.selectedCondition = condition;
    });

    EventBus.$on('selected_condition.close', () => {
      this.add_condition = false;
      this.selectedCondition = null;
      this.editedRule = null;
    });

    EventBus.$on('condition_selection.back', () => {
      this.selectedCondition = null;
      this.editedRule = null;
    });

    EventBus.$on('conditions_selection.commit', (payload) => {
      //
      if (!payload.condition.steps) {
        payload.condition.vendor = 'brandbot';
        payload.condition.icon_url = `https://assets.brandbot.com/public/icons/conditions/${payload.condition.uuid}.svg`;
      }
      // If we're editing, let's simply replace the values we're editing
      if (this.editedRule) {
        this.contact_list = {
          ...this.contact_list,
          rule: [
            ...this.contact_list.rule.slice(0, this.editedRuleIndex),
            payload,
            ...this.contact_list.rule.slice(this.editedRuleIndex + 1),
          ],
        };
      }

      if (this.contact_list.rule && !this.editedRule) {
        // We replace similar one if it exists AND if it is supposed to be unique
        if (
          this.contact_list.rule.filter(
            (r) => r.condition.uuid === payload.condition.uuid
          ).length &&
          payload.condition.unique
        ) {
          this.contact_list.rule = this.contact_list.rule.filter(
            (r) => r.condition.uuid !== payload.condition.uuid
          );

          this.contact_list.rule.push(payload);
        } else {
          // Or we simply push if new
          this.contact_list.rule.push(payload);
        }
      } else if (!this.contact_list.rule && !this.editedRule) {
        // If current rule is empty, we initialize and push to.
        this.contact_list.rule = [];
        this.contact_list.rule.push(payload);
      }

      // Reset data holders to initial state.
      this.add_condition = false;
      this.selectedCondition = null;
      this.editedRule = null;
      this.editedRuleIndex = null;
    });
  },
  beforeUnmount() {
    EventBus.$off('conditions_selection.commit');
    EventBus.$off('selected_condition.close');
    EventBus.$off('conditions_selection.pick');
    EventBus.$off('condition_selection.back');
  },
  methods: {
    addCondition() {
      this.add_condition = true;
    },
    goBack() {
      EventBus.$emit('selected_condition.close');
    },
    closeSidebar({
      shouldResetRules = true,
      emitConditionSelection = true,
    } = {}) {
      if (
        this.$store.getters.featureFlags.newCustomAutomationSegment &&
        shouldResetRules
      ) {
        this.contact_list.rule = this.initialRules;
      }
      EventBus.$emit('contact_list.conditions_sidebar.close');
      if (emitConditionSelection) {
        EventBus.$emit('uia.condition.selection', this.contact_list.rule);
      }
    },
    deleteCondition(index, confirm = false) {
      if (!confirm) {
        this.contact_list = {
          ...this.contact_list,
          rule: this.contact_list.rule.map((r, i) =>
            i === index ? { ...r, confirm: true } : r
          ),
        };
        return;
      }

      this.contact_list = {
        ...this.contact_list,
        rule: this.contact_list.rule.filter((_, i) => i !== index),
      };
    },
    editCondition(rule, index) {
      this.editedRule = rule;
      this.editedRuleIndex = index;
      this.add_condition = true;
      EventBus.$emit('selected_condition.edit', rule);
      this.selectedCondition = rule;
    },
    saveSmartRule(event) {
      if (!this.contact_list?.rule?.length && !this.hasChanges) return;

      if (this.$store.getters.featureFlags.newCustomAutomationSegment) {
        this.isSaving = true;
      }

      const target = event.srcElement || event.target;
      const originalInner = target.innerHTML;

      target.disabled = true;
      target.innerHTML = 'Loading...';

      const rules = [];
      this.contact_list.rule.forEach((condition) => {
        //
        if (condition.condition.vendor === 'brandbot') {
          rules.push(condition);
        } else {
          const rule = api.UIASmartRule(condition);
          rules.push({ condition: rule });
        }
      });

      const payload = {
        contact_list_id: this.contact_list.id,
        rule: JSON.stringify(rules),
      };

      api
        .saveSmartRule(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          EventBus.$emit('contact_list.refresh');
          if (this.contact_list.rule?.length > 0) {
            EventBus.$emit(
              'contact_list.refresh',
              this.contact_list.rule[0].condition.uuid
            );
          }
          this.closeSidebar({
            shouldResetRules: false,
            emitConditionSelection: !this.campaignItem,
          });
          if (this.campaignItem) {
            // Sync parent (sidebar edits a clone; same as non-UIA ConditionsSidebar).
            // cloneDeep so the snapshot used on campaign_item.refresh is the saved
            // rule, not a stale reference to pre-save parent state.
            EventBus.$emit(
              'uia.condition.selection',
              cloneDeep(this.contact_list.rule ?? [])
            );
            // Rule is already persisted by saveSmartRule above. Only persist
            // time_rule (choice/relative) on the campaign item — do not call
            // saveSmartRule again with parent state (can overwrite DB wrongly).
            EventBus.$emit('campaign_item.persist_time_rule');
          }
          target.disabled = false;
          target.innerHTML = originalInner;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
          target.innerHTML = originalInner;
          target.disabled = false;
        })
        .finally(() => {
          this.isSaving = false;
        });
    },
    isUIAStepVisibleInSummary,
    isUIACondition: (condition) =>
      Boolean(condition.template_uuid && condition.template_version_uuid),
  },
};
</script>
<style lang="scss">
@import 'src/scss/global/_variables.scss';

.conditions-sidebar {
  &.old {
    position: fixed;
    right: 0;
    top: 0;
    z-index: 100;
    width: 48rem;
    height: 100vh;
    background-color: #f4f8fa;
    box-shadow: -1px 0 10px 0 rgba(139, 155, 172, 0.36);
    border-radius: 3px;
    overflow-x: hidden;
    overflow-y: hidden;
  }

  .conditions-sidebar-body {
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    align-items: center;
    overflow-y: scroll;
    scrollbar-width: none;
    -ms-overflow-style: none;
    height: calc(100vh - 135px);

    .conditions-rule {
      padding-bottom: 1rem;
    }
    .spacer {
      margin-top: 48px;
    }
    &.old {
      padding: 2rem;
      margin-bottom: 0 !important;
      background-color: #f4f8fa;
    }
  }

  .conditions-sidebar-footer {
    &.old {
      width: 100%;
      position: absolute;
      bottom: 0;
      background-color: #0f7fd3;
      padding: 1rem 1.5rem 1rem 1rem;
      display: flex;
      justify-content: flex-start;
      align-items: center;
    }
    .save-info-text {
      margin: 1rem;
      padding: 0;
      font-size: 0.7rem;
      color: #ffffff;
      line-height: 1.25rem;
      text-align: left;
      width: 100%;
    }
  }
}

.conditions-rule {
  padding: 0 1rem;
  width: 100%;
  margin-bottom: 1rem;
  &:first-child {
    margin-top: 1rem;
  }

  .rule {
    width: 100%;
    background-color: #ffffff;
    box-shadow: 0 1px 0 0 rgba(217, 231, 240, 0.5);
    border: solid 1px #d9e7f0;
    border-radius: 6px;
    transition: all 150ms ease-in-out;
    margin-bottom: 1rem;

    .confirm-header {
      display: none;
    }

    &.confirm {
      border-color: #ec6b6b;

      &:hover {
        border-color: #ec6b6b;
      }

      .confirm-header {
        display: block;
        background-color: #ec6b6b;
        color: white;
        padding: 1rem;
        padding-top: 0.75rem;
      }
    }

    &:last-child {
      margin-bottom: 0;
    }

    &:hover {
      border: 1px solid #579dd5;
      box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.15);
    }

    .header {
      padding: 1rem;
      padding-bottom: 0;
      font-size: 0.875rem;
      font-weight: 600;
      line-height: 1.25rem;
      color: #1d364b;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;

      .remove {
        cursor: pointer;
        font-size: 0.5rem;
        color: #acc4d1;
        text-transform: uppercase;
        min-width: 4rem;
      }

      .icon {
        margin-left: 0.5rem;
      }
    }

    .body-container {
      padding: 1rem;
      padding-top: 0;

      .body {
        padding-top: 1rem;
        text-transform: capitalize;
        color: #8b9bac;
        font-size: 0.75rem;
        line-height: 1rem;
        padding-bottom: 1rem;

        .title {
          font-weight: 600;
          color: #617080;
          min-width: 8rem;
          width: 18rem;
          margin-right: 0.5rem;
        }

        .disable-caps {
          text-transform: none;
        }

        .row {
          display: flex;
          justify-content: flex-start;
          align-items: flex-start;
          line-height: 1.25rem;
          margin: 0 0 0.25rem;

          &:last-child {
            margin-bottom: 0;
          }
        }
      }
    }
  }
}

.confirm-header .actions {
  margin-top: 0.625rem;
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
}

.header img {
  width: 1rem;
  height: 1rem;
  flex-grow: 0;
  flex-shrink: 0;
  margin-right: 0.25rem;
}

.and-separator {
  color: #617080;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  margin-bottom: 1rem;
  margin-top: 1rem;
  text-align: center;
}

.conditions-rule > div:last-child .and-separator {
  display: none;
}

img.empty {
  width: 15rem;
  margin-bottom: 2rem;
}
</style>
