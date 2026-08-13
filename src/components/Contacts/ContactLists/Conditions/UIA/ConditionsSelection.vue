<template>
  <transition>
    <!--    -->
    <div
      v-if="!selectedCondition"
      :class="{
        'conditions-sidebar selection': true,
        old: !$store.getters.featureFlags.newCustomAutomationSegment,
      }"
    >
      <RuleHeader
        title="Add New Condition"
        v-if="$store.getters.featureFlags.newCustomAutomationSegment"
      />
      <div class="conditions-sidebar-header" v-else>
        <div class="back-button" @click="goBackFromConditionList">
          <ApolloIcon icon="arrow-left" />
        </div>
        Select a condition to add
      </div>
      <div
        :class="{
          'conditions-sidebar-body': true,
          old: !$store.getters.featureFlags.newCustomAutomationSegment,
        }"
      >
        <BBForm @submit.prevent>
          <BBFormItem>
            <label
              v-if="!$store.getters.featureFlags.newCustomAutomationSegment"
              >Conditions Filtering</label
            >
            <ApolloInput v-model="query" placeholder="Search..." />
          </BBFormItem>
        </BBForm>
        <div
          :class="{
            'condition-types': true,
            old: !$store.getters.featureFlags.newCustomAutomationSegment,
          }"
        >
          <LoadingBox v-if="isLoading" />
          <div
            class="condition-type"
            v-for="condition in conditionTypesFiltered"
            @click="pickCondition(condition)"
            :key="condition.uuid"
          >
            <span class="label-dev" v-if="condition.version_status === 'dev'"
              >DEV</span
            >
            <img alt="icon" :src="condition.icon_url" />
            <div>
              <div class="header">{{ condition.name }}</div>
              <div class="description" v-html="condition.description"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <!--    -->
    <div
      v-else
      :class="{
        'conditions-sidebar rules': true,
        old: !$store.getters.featureFlags.newCustomAutomationSegment,
      }"
    >
      <GlobalRuleHeader
        ruleName=""
        v-if="!$store.getters.featureFlags.newCustomAutomationSegment"
      />

      <RuleHeader
        :title="
          selectedCondition.uuid === 'd323c020-0569-4f1e-ab1d-f56672d66610'
            ? 'Joins a Membership for the first time'
            : selectedCondition.name
        "
        v-if="$store.getters.featureFlags.newCustomAutomationSegment"
      />
      <div class="condition-header-padding" v-else>
        <div>
          <span class="label-dev" v-if="condition.version_status === 'dev'"
            >DEV</span
          >
          <div class="go-back-button" @click="goBack">
            <ApolloIcon icon="chevron-left" />
            <span class="go-back-text">Go back</span>
          </div>
          <div class="condition-header-style">{{ condition.name }}</div>
          <div
            class="condition-description-style"
            v-html="condition.description"
          ></div>
        </div>
        <div v-if="$store.getters.isDevAccount" class="test-runner-cont">
          <span class="label-dev">DEV</span>
          <div>
            External Condition Template ID: <b>{{ extConditionTemplateID }}</b>
          </div>
          <div>
            External Condition Version ID:
            <b>{{ condition.external_condition_version_id }}</b>
          </div>
          <ApolloButton @click="testCondition()">Test Condition</ApolloButton>
        </div>
        <ApolloModal
          :is-open="testDialogVisible"
          @modalClosed="handleCloseDialog"
        >
          <template #title>Condition Runner Test Data</template>
          <template #body>
            <div class="preview-box">
              <ApolloTabs v-model="previewTab">
                <ApolloTab target="first">Request Payload</ApolloTab>
                <ApolloTab target="second">Contact List</ApolloTab>
              </ApolloTabs>
              <div class="pre-wrapper">
                <pre v-if="previewTab === 'first'">{{
                  testPayloadPreview
                }}</pre>
                <pre v-if="previewTab === 'second'">{{
                  testContactListPreview
                }}</pre>
              </div>
            </div>
          </template>
          <template #secondary
            ><div class="footer-cont">
              <ApolloButton
                @click="testDialogVisible = false"
                variant="secondary"
                >Close
              </ApolloButton>
            </div>
          </template>
          <template #primary>
            <span
              class="contact-count"
              v-if="previewTab === 'second' && testContactListCount !== ''"
              >Contact Count: {{ testContactListCount }}</span
            >
          </template>
        </ApolloModal>
      </div>
      <div
        :class="{
          'conditions-sidebar-body': true,
          old: !$store.getters.featureFlags.newCustomAutomationSegment,
        }"
      >
        <div class="conditions-sidebar-body-inner">
          <BrandBotField
            v-if="condition.vendor === 'brandbot'"
            :selectedCondition="condition"
            class="brandbot"
            :editedRule="editedRule"
            @didValidate="validateSteps"
            :cancelProps="cancelProps"
          />
          <div v-else>
            <LoadingBox v-if="isLoadingSteps" />
            <div
              v-for="(item, visibleIdx) in visibleConditionSteps"
              :key="`${item.__id}-${!!item.optional}-${!!item.included}`"
              style="width: 100%"
            >
              <div
                v-if="item.optional && isFirstOptionalStep(visibleIdx)"
                class="optional-filters-heading"
              >
                Optional Filters
              </div>
              <div
                style="padding-left: 1.25rem; padding-right: 1.25rem"
                :class="{
                  'step-before-optional-filters':
                    isStepBeforeOptionalFilters(visibleIdx),
                }"
              >
                <UiaConditionStepField
                  :key="`${item.__id}-field-${!!item.optional}-${!!item.included}`"
                  :field-prop="item"
                  :display-step-number="visibleIdx + 1"
                  :template-uuid="condition.template_uuid"
                  @update:included="setOptionalStepIncluded(item, $event)"
                  @didValidate="validateSteps"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div
        class="save-condition-container"
        v-if="condition.vendor !== 'brandbot'"
      >
        <span class="save-condition-btn bb-inline-block">
          <ApolloButton
            variant="primary"
            :fullWidth="true"
            :disabled="!isSaveEnabled"
            @click="commitCondition"
            >Save Condition
          </ApolloButton></span
        >
      </div>
    </div>
  </transition>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import UiaConditionStepField from './Fields/UiaConditionStepField.vue';
import GlobalRuleHeader from '../../../../Global/GlobalRuleHeader.vue';
import LoadingBox from '../../../../Global/LoadingBox.vue';
import BrandBotField from './Fields/BrandBotField.vue';
import RuleHeader from '../SidebarComponents/RuleHeader.vue';
import { conditionsToExclude } from '@/values/legacyConditions';

export default {
  props: ['selectedCondition', 'editedRule'],
  data() {
    return {
      isSaveEnabled: false,
      isLoading: false,
      isLoadingSteps: false,
      condition: {},
      conditions: [],
      query: '',
      testDialogVisible: false,
      testPayloadPreview: {},
      testContactListPreview: {},
      previewTab: 'first',
      extConditionTemplateID: '',
      testContactListCount: '',
    };
  },
  watch: {
    selectedCondition(newVal) {
      if (newVal == null) {
        return;
      }
      this.loadSelectedCondition(newVal);
    },
    condition() {
      this.validateSteps();
    },
  },
  components: {
    BrandBotField,
    LoadingBox,
    UiaConditionStepField,
    GlobalRuleHeader,
    RuleHeader,
  },
  mounted() {
    if (this.editedRule) {
      if (this.editedRule.condition?.vendor === 'brandbot') {
        this.loadSelectedCondition(this.editedRule);
      } else {
        this.loadSelectedCondition(this.editedRule.condition);
      }
      this.isLoading = false;
      return;
    }
    this.isLoading = true;
    api
      .getContactListsAvailableConditionTypesUIA(
        this.$store.getters.isDevAccount
      )
      .then((response) => {
        if (this.$store.getters.featureFlags.enableHorizontalConditionBuilder) {
          this.conditions = response.filter(
            ({ template_uuid }) => !conditionsToExclude.includes(template_uuid)
          );
        } else this.conditions = response;
        this.isLoading = false;
      })
      .catch((err) => {
        this.$message({ type: 'error', message: err });
        this.isLoading = false;
      });
  },
  computed: {
    conditionTypesFiltered() {
      let conditions = this.conditions;
      if (this.query) {
        conditions = conditions.filter(
          (c) => c.name.toLowerCase().indexOf(this.query.toLowerCase()) > -1
        );
      }
      return conditions;
    },
    cancelProps() {
      return {
        label: 'Back',
        onClick: this.goBack,
      };
    },
    visibleConditionSteps() {
      if (!this.condition?.steps?.length) return [];
      return this.condition.steps.filter((step) => !step.hidden);
    },
  },
  methods: {
    handleCloseDialog() {
      this.testDialogVisible = false;
    },
    testCondition() {
      this.testDialogVisible = true;
      const payload = api.UIASmartRule({ condition: this.condition });
      api
        .conditionTestRunner(payload)
        .then((response) => {
          if (!response.success && response.error) {
            this.testPayloadPreview = response.error;
            this.testContactListPreview = response.error;
          }
          if (!response.error && response.success) {
            this.testPayloadPreview = response.payload;
            const contact_list = response.success.contact_list || [];
            this.testContactListPreview =
              contact_list.length > 0
                ? contact_list.join('\n')
                : '--empty list--';
            this.testContactListCount =
              response.success.contact_count.toString();
          }
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    goBackFromConditionList() {
      EventBus.$emit('selected_condition.close');
    },
    goBack() {
      EventBus.$emit(
        this.editedRule
          ? 'selected_condition.close'
          : 'condition_selection.back'
      );
    },
    pickCondition(condition) {
      EventBus.$emit('conditions_selection.pick', condition);
    },
    commitCondition() {
      EventBus.$emit('conditions_selection.commit', {
        condition: this.condition,
      });
    },
    loadSelectedCondition(newVal) {
      if (newVal.version_uuid === 'N/A') {
        // brandbot's legacy conditions (NEW)
        this.condition = { ...newVal };
        this.condition.uuid = newVal.template_uuid;
        this.condition.vendor = 'brandbot';
        return;
      }
      if (newVal.condition?.vendor === 'brandbot') {
        // brandbot's legacy conditions (EDIT)
        this.condition = { ...newVal };
        this.condition.uuid = newVal.condition.uuid;
        this.condition.vendor = 'brandbot';
        this.condition.name = newVal.condition.name;
        this.condition.icon_url = newVal.condition.icon_url;
        this.condition.description = newVal.condition.description; //(needed? legacy conditions don't save description)
        return;
      }

      this.isLoadingSteps = true;
      this.condition = {};
      this.$log(JSON.stringify(newVal));
      api
        .getConditionTypeUIA(newVal)
        .then((response) => {
          this.extConditionTemplateID =
            response.condition_template.external_condition_template_id;
          this.condition = response.condition_template_version;
          this.initializeOptionalSteps();
          if (newVal && newVal.steps) {
            newVal.steps.forEach((step) => {
              const c = this.condition.steps.find(
                (x) =>
                  x.type === step.type && x.external_id === step.external_id
              );
              this.$log(JSON.stringify(step));
              if (c?.type) {
                c.default = step.default;
                if (c.optional && step.included !== undefined) {
                  c.included = step.included;
                }
              }
            });
          }
          this.isLoadingSteps = false;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
          this.isLoadingSteps = false;
        });
    },
    initializeOptionalSteps() {
      this.condition.steps?.forEach((step) => {
        if (step.optional && step.included === undefined) {
          step.included = false;
        }
      });
    },
    isFirstOptionalStep(visibleIdx) {
      const steps = this.visibleConditionSteps;
      if (!steps[visibleIdx]?.optional) return false;
      if (visibleIdx === 0) return true;
      return !steps[visibleIdx - 1]?.optional;
    },
    isStepBeforeOptionalFilters(visibleIdx) {
      const steps = this.visibleConditionSteps;
      const nextStep = steps[visibleIdx + 1];
      return !steps[visibleIdx]?.optional && nextStep?.optional;
    },
    setOptionalStepIncluded(step, included) {
      step.included = included;
      if (!included) {
        step.isValid = true;
      }
      this.validateSteps();
    },
    validateSteps() {
      let isValid = false;
      if (this.condition && this.condition.steps) {
        isValid = true;
        this.condition.steps.forEach((x) => {
          if (x.hidden) return;
          if (x.optional && x.included !== true) return;
          isValid = isValid && x.isValid;
        });
        this.$log(this.condition.steps.map((x) => x.isValid));
      }
      this.isSaveEnabled = isValid;
    },
  },
};
</script>

<style lang="scss" scoped>
.back-button {
  width: 1.5rem;
  height: 1.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f2f6fa;
  margin-right: 1.25rem;
  cursor: pointer;

  :deep(xpl-icon) {
    color: #afbcca;
    transition: color 150ms ease-in-out;
  }

  &:hover :deep(xpl-icon) {
    color: #1d364b;
  }
}

form {
  width: 100%;
  max-height: 80px;
}

.conditions-sidebar {
  background-color: #fff;
  height: calc(100vh - 61px);

  border-left: unset;
  position: relative;
  &.old {
    position: fixed;
  }

  &.selection {
    .conditions-sidebar-header {
      justify-content: flex-start;
      background-color: #fff;
      padding: 2rem 1.5rem;
      display: flex;
    }

    .conditions-sidebar-body {
      padding: 1rem 1rem 40px 1rem;
      justify-content: flex-start;
      align-items: flex-start;
      background-color: #f4f8fa;

      &.old {
        height: 100%;
        padding-top: 1rem;
        padding-left: 1.5rem;
        padding-right: 1.5rem;
      }

      spacer {
        width: 100%;
        height: 20px;
      }

      .condition-types {
        width: 100%;
        display: block;
        margin: 0;
        &.old {
          margin: 1.5rem 0 3.5rem;
          height: calc(100vh - 10% - 80px);
        }
        padding: 0 1rem;
        overflow-y: scroll;
        scrollbar-width: none;
        -ms-overflow-style: none;

        .condition-type {
          display: flex;
          justify-content: flex-start;
          align-items: flex-start;
          width: 100%;
          border-radius: 6px;
          background-color: #ffffff;
          box-shadow: 0 1px 0 0 rgba(217, 231, 240, 0.5);
          border: solid 1px #d9e7f0;
          margin-bottom: 1rem;
          padding: 0.75rem;
          transition: all 150ms ease-in-out;

          &:hover {
            cursor: pointer;
            background-color: #ebf4fa;
            box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.15);
            border-color: #007ace;
          }

          .header {
            font-weight: 600;
            line-height: 1;
          }

          position: relative;
          overflow: hidden;

          .label-dev {
            background: red;
            color: white;
            padding: 0px 12px;
            font-size: 0.5rem;
            position: absolute;
            transform: rotate(-45deg);
            top: 4px;
            left: -10px;
          }

          img {
            width: 1.25rem;
            height: 1.25rem;
            flex-shrink: 0;
            flex-grow: 0;
            margin-right: 1rem;
            overflow: hidden;
            color: transparent;
          }

          &:last-child {
            margin-bottom: 48px;
          }

          .description {
            margin-top: 0.5rem;
            font-size: 0.75rem;
            line-height: 1rem;
            color: #617080;
          }
        }
      }
    }
  }

  &.rules {
    background-color: #f4f8fa;
    overflow-x: hidden;
    overflow-y: hidden;

    .condition-header-padding {
      display: flex;
      justify-content: space-between;
      padding: 1.5rem 1.875rem 1.875rem 1.5rem;
      border-bottom: solid 1px #ccd6e0;
      background-color: white;

      position: relative;
      overflow: hidden;

      .label-dev {
        background: red;
        color: white;
        padding: 0px 12px;
        font-size: 0.5rem;
        position: absolute;
        transform: rotate(-45deg);
        top: 4px;
        left: -10px;
      }
    }

    .condition-header-style {
      margin-top: 0;
      padding-top: 0;
      font-size: 26px;
      font-weight: 400;
      line-height: 2rem;
      letter-spacing: 0.15px;
      color: #161e27;
    }

    .back-button {
      height: 1.5rem;
      display: flex;
      flex-shrink: 0;
      flex-grow: 0;
      align-items: center;
      justify-content: center;
      margin-right: 1rem;
      cursor: pointer;
    }

    .back-button :deep(xpl-icon) {
      flex-shrink: 0;
      flex-grow: 0;
      color: #afbcca;
      font-size: 1rem;
      transition: color 150ms ease-in-out;
    }

    .back-button .text {
      margin-left: 6px;
      font-size: 14px;
      font-weight: normal;
      font-stretch: normal;
      font-style: normal;
      line-height: 1.43;
      letter-spacing: normal;
      color: #161e27;
    }

    .back-button:hover :deep(xpl-icon) {
      color: #1d364b;
    }

    .conditions-sidebar-body {
      padding: 0;
      justify-content: flex-start;
      align-items: flex-start;
      width: 100%;
      overflow-x: unset;
      overflow-y: auto;
      height: calc(100% - 10px);

      &.old {
        height: calc(100% - 276px);
      }

      &.brandbot {
        height: calc(100% - 142px);
      }

      .conditions-sidebar-body-inner {
        width: 100%;
        padding-top: 1rem;
        padding-bottom: 6rem;

        ::v-deep .sidebar-inner {
          padding-top: 0 !important;
        }

        .brandbot {
          padding: 0 1rem;
        }
      }
    }

    .go-back-button {
      position: relative;
      right: 6px;
      bottom: 9px;
      cursor: pointer;
    }

    .go-back-text {
      position: relative;
      bottom: 7px;
      right: 5px;
      color: #617080;
      font-size: 14px;
      cursor: pointer;
    }

    .save-condition-container {
      position: fixed;
      bottom: 0px;
      padding: 15px;
      margin-left: 0;
      width: 100%;
      z-index: 100;
    }
  }
}

.preview-box {
  position: relative;
  background: #fafafa;
  border: 1px solid #ddd;
  border-radius: 5px;
  font-size: 16px;
  padding: 20px 15px 20px;
  font-weight: 500;
  margin: 10px 0;
  color: #333;
}

.preview-title {
  position: absolute;
  top: 0;
  left: 0;
  font-size: 10px;
  text-transform: uppercase;
  background: #eee;
  font-weight: 600;
  border: 1px solid #ddd;
  border-top: 0;
  border-left: 0;
  border-radius: 5px 0 5px 0;
  padding: 5px 12px;
  letter-spacing: 1px;
}

.footer-cont {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
}

.contact-count {
  font-size: 14px;
  margin-right: 12px;
}

.test-runner-cont {
  display: flex;
  flex-direction: column;
  font-size: 12px;
  padding: 4px 20px;
  position: relative;
  border-radius: 4px;
  border: 1px solid rgb(204, 214, 224);
  overflow: hidden;
  width: 14rem;

  > div {
    margin-bottom: 6px;
  }
}

.pre-wrapper {
  margin: 1.5rem 0;
  border-radius: 4px;
  border: 1px solid rgb(204, 214, 224);
  background: #f0f0f0;
  height: 200px;
  overflow: auto;
  pre {
    font-size: 12px;
  }
}

.step-before-optional-filters {
  ::v-deep .field-container {
    margin-bottom: 0;
  }
}

.optional-filters-heading {
  font-size: 1rem;
  font-weight: 700;
  line-height: 1rem;
  color: #617080;
  letter-spacing: 0.5px;
  padding: 0 20px;
  margin: 28px 0;
}
</style>
