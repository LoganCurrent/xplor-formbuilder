<template>
  <div class="bb-container condition-container">
    <div class="sidebar-inner" style="width: 100%">
      <TimeFrameField
        fieldIndex="0"
        title="When Did The Visit Occur?"
        fieldStep="1"
        :selectedOption="timeframeComparison"
        @update:selectedOption="timeframeComparison = $event"
        :valueOne="timeframeValue"
        @update:valueOne="timeframeValue = $event"
        pastLabel="days ago"
        :hidePast="false"
        :hideFuture="true"
        :hideTimeType="false"
        :goalList="null"
        id="22"
      />
      <BooleanField
        fieldIndex="1"
        title="Which Visits?"
        fieldStep="2"
        yesText="All visits"
        noText="Specific visits"
        :selection="selectionVisit"
        @update:selection="selectionVisit = $event"
        :showLabel="true"
        descLabel="Options include class name, payment option, instructors, and class time"
        id="23"
      />
      <div v-if="!selectionVisit" class="condition-banner-style">
        Drill Down Options
      </div>
      <MultiSelectField
        v-if="!selectionVisit"
        fieldIndex="2"
        title="Which Class Name(s)?"
        fieldStep="3"
        anyLabel="Any class name(s)"
        specificLabel="Specific class name(s)"
        specificAnyLabel="Any of the following class names"
        specificExclusionLabel="Any except the following"
        :selectedOptions="selectedClassNames"
        @update:selectedOptions="selectedClassNames = $event"
        :specificChoice="classNameType"
        @update:specificChoice="classNameType = $event"
        :exclusionChoice="classNameExclusionOption"
        @update:exclusionChoice="classNameExclusionOption = $event"
        :options="classNames"
        selectKey="id"
        id="452"
      />
      <div class="field-container" v-if="!selectionVisit">
        <div class="card-condition">
          <div class="bb-row">
            <div style="width: 6.25%" class="step-col bb-col">
              <div class="field-step">4</div>
            </div>
            <div style="width: 50%" class="body-col bb-col">
              <span class="field-title">Which Payment Option(s)?</span>
              <div class="option-body">
                <ApolloChoicelist
                  v-model="paymentOptionType"
                  name="payment_option_type"
                  :choices="[
                    { label: 'With any payment option', value: 'any' },
                    {
                      label: 'Only specific payment options',
                      value: 'specific',
                    },
                  ]"
                />
                <ApolloCheckbox
                  class="membership-check checks"
                  v-if="paymentOptionType === 'specific'"
                  v-model="membershipTypeChecked"
                  >Membership Types</ApolloCheckbox
                >
                <div
                  class="desc-container"
                  v-if="
                    membershipTypeChecked && paymentOptionType === 'specific'
                  "
                >
                  <SelectionField
                    :descLabel="'Any of the following membership types'"
                    :filterOption="membershipOptionExclusionOption"
                    @update:filterOption="
                      membershipOptionExclusionOption = $event
                    "
                    :choice="selectedMembershipOptions"
                    @update:choice="selectedMembershipOptions = $event"
                    :options="membershipTypes"
                    :selectKey="'id'"
                    style="margin-bottom: 16px"
                    :showAny="true"
                    anyLabel="membership type"
                  />
                </div>
                <ApolloCheckbox
                  class="credit-check checks"
                  v-if="paymentOptionType === 'specific'"
                  v-model="creditTypeChecked"
                  >Credit Types</ApolloCheckbox
                >
                <div
                  class="desc-container"
                  v-if="creditTypeChecked && paymentOptionType === 'specific'"
                >
                  <SelectionField
                    :descLabel="'Any of the following credit types'"
                    :filterOption="creditOptionExclusionOption"
                    @update:filterOption="creditOptionExclusionOption = $event"
                    :choice="selectedCreditOptions"
                    @update:choice="selectedCreditOptions = $event"
                    :options="creditTypes"
                    :selectKey="'id'"
                    :showAny="true"
                    anyLabel="credit type"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <MultiSelectField
        v-if="!selectionVisit"
        fieldIndex="4"
        title="Which Class Instructor(s)?"
        fieldStep="5"
        anyLabel="Any class instructor(s)"
        specificLabel="Specific class instructor(s)"
        specificAnyLabel="Any of the following class instructors"
        specificExclusionLabel="Any except the following"
        :selectedOptions="selectedClassInstructors"
        @update:selectedOptions="selectedClassInstructors = $event"
        :specificChoice="classInstructorType"
        @update:specificChoice="classInstructorType = $event"
        :exclusionChoice="classInstructorExclusionOption"
        @update:exclusionChoice="classInstructorExclusionOption = $event"
        :options="classInstructors"
        selectKey="id"
        id="458"
      />
      <MultiSelectField
        v-if="!selectionVisit"
        fieldIndex="5"
        title="Which Class Time(s)?"
        fieldStep="6"
        anyLabel="Any class time(s)"
        specificLabel="Specific class time(s)"
        specificAnyLabel="Any of the following class times"
        specificExclusionLabel="Any except the following"
        :selectedOptions="selectedClassTimes"
        @update:selectedOptions="selectedClassTimes = $event"
        :specificChoice="classTimeType"
        @update:specificChoice="classTimeType = $event"
        :exclusionChoice="classTimeExclusionOption"
        @update:exclusionChoice="classTimeExclusionOption = $event"
        :options="classTimes"
        :labelFormat="formatMTClassTime"
        selectKey="id"
        id="747"
      />
    </div>
    <SidebarFooter
      :save="saveProps"
      :cancel="cancelProps"
      v-if="$store.getters.featureFlags.newCustomAutomationSegment"
    />
    <div
      class="save-condition-container"
      v-if="
        showSaveButton &&
        !$store.getters.featureFlags.newCustomAutomationSegment
      "
    >
      <span class="save-condition-btn bb-inline-block">
        <ApolloButton
          variant="primary"
          :fullWidth="true"
          @click="commitCondition"
          >Save</ApolloButton
        ></span
      >
    </div>
  </div>
</template>
<script>
import * as api from '@/api';
import BooleanField from '@/components/Contacts/ContactLists/Conditions/Fields/BooleanField.vue';
import MultiSelectField from '@/components/Contacts/ContactLists/Conditions/Fields/MultiSelectField.vue';
import SelectionField from '@/components/Contacts/ContactLists/Conditions/Fields/SelectionField.vue';
import TimeFrameField from '@/components/Contacts/ContactLists/Conditions/Fields/TimeFrameField.vue';
import EventBus from '@/event-bus';
import clearOptionsMixin from '../mixins/clearOptionsMixin';
import SidebarFooter from '../SidebarComponents/SidebarFooter.vue';
import formatMTClassTime from './utils/formatMTClassTime';
import sortClassTimes from './utils/sortClassTimes';

export default {
  props: ['condition', 'editedRule', 'goalList', 'cancelProps'],
  mixins: [clearOptionsMixin],
  components: {
    TimeFrameField,
    MultiSelectField,
    BooleanField,
    SelectionField,
    SidebarFooter,
  },
  data() {
    return {
      timeframeComparison: null,
      timeframeValue: 1,
      selectionVisit: true,
      classNameType: 'any',
      classNameExclusionOption: 'any',
      selectedClassNames: [],
      classNames: [],
      classInstructorType: 'any',
      classInstructorExclusionOption: 'any',
      selectedClassInstructors: [],
      classInstructors: [],
      classTimeType: 'any',
      classTimeExclusionOption: 'any',
      selectedClassTimes: [],
      classTimes: [],
      membershipTypeChecked: false,
      creditTypeChecked: false,
      membershipTypes: [],
      creditTypes: [],
      paymentOptionType: 'any',
      creditOptionExclusionOption: 'any',
      membershipOptionExclusionOption: 'any',
      selectedCreditOptions: [],
      selectedMembershipOptions: [],
    };
  },
  created() {
    this.fetchInstructors();
    this.fetchClasses();
    this.fetchMemberships();
    this.fetchCredits();
    this.fetchClassTimes();

    // Setup watchers for field type changes
    this.setupFieldTypeWatchers();

    if (this.editedRule) {
      this.timeframeComparison = this.editedRule.first_visit_comparison;
      if (this.editedRule.first_visit_comparison === 'sinceEntering') {
        this.timeframeComparison = 'allTime';
      }
      this.timeframeValue = this.editedRule.first_visit_value;

      this.selectionVisit = this.editedRule.all_first_visits;

      this.selectedClassNames = this.editedRule.class_names;
      this.classNameExclusionOption = this.editedRule.class_name_exclusion;
      this.classNameType = this.editedRule.class_name_option;

      this.selectedClassInstructors = this.editedRule.class_instructors;
      this.classInstructorExclusionOption =
        this.editedRule.class_instructor_exclusion;
      this.classInstructorType = this.editedRule.class_instructor_option;

      this.selectedClassTimes = this.editedRule.class_times;
      this.classTimeExclusionOption = this.editedRule.class_time_exclusion;
      this.classTimeType = this.editedRule.class_time_option;

      this.selectedMembershipOptions = this.editedRule.membership_options;
      this.selectedCreditOptions = this.editedRule.credit_options;
      this.creditOptionExclusionOption =
        this.editedRule.credit_option_exclusion;
      this.membershipOptionExclusionOption =
        this.editedRule.membership_option_exclusion;
      this.paymentOptionType = this.editedRule.payment_option_option;
      this.creditTypeChecked = this.editedRule.credit_types_checked;
      this.membershipTypeChecked = this.editedRule.membership_types_checked;
    }
  },
  computed: {
    showSaveButton() {
      if (!this.timeframeComparison) {
        return false;
      }
      if (
        (this.timeframeComparison === 'before' ||
          this.timeframeComparison === 'after' ||
          this.timeframeComparison === 'between' ||
          this.timeframeComparison === 'specificDate') &&
        Number.isInteger(this.timeframeValue)
      ) {
        return false;
      }
      if (
        this.timeframeComparison === 'between' &&
        !this.timeframeValue?.length
      ) {
        return false;
      }

      if (!this.selectionVisit) {
        if (
          this.classNameType === 'specific' &&
          !this.selectedClassNames.length
        ) {
          return false;
        }

        if (
          this.classInstructorType === 'specific' &&
          !this.selectedClassInstructors.length
        ) {
          return false;
        }

        if (
          this.classTimeType === 'specific' &&
          !this.selectedClassTimes.length
        ) {
          return false;
        }

        if (
          this.paymentOptionType === 'specific' &&
          !this.creditTypeChecked &&
          !this.membershipTypeChecked
        ) {
          return false;
        }

        if (
          this.paymentOptionType === 'specific' &&
          this.creditTypeChecked &&
          this.creditOptionExclusionOption !== 'all'
        ) {
          if (!this.selectedCreditOptions.length) {
            return false;
          }
        }

        if (
          this.paymentOptionType === 'specific' &&
          this.membershipTypeChecked &&
          this.membershipOptionExclusionOption !== 'all'
        ) {
          if (!this.selectedMembershipOptions.length) {
            return false;
          }
        }
        return true;
      }
      return true;
    },
    saveProps() {
      return {
        label: 'Save Condition',
        disabled: !this.showSaveButton,
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
  },
  methods: {
    formatMTClassTime,
    async fetchClassTimes() {
      try {
        const response = await api.MTClassTimes();
        this.classTimes = sortClassTimes(response.class_times);
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    async fetchInstructors() {
      try {
        const response = await api.MTInstructors();
        this.classInstructors = response.instructors;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    async fetchMemberships() {
      try {
        const response = await api.getMTMemberships();
        this.membershipTypes = response.memberships;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    async fetchCredits() {
      try {
        const response = await api.MTCredits();
        this.creditTypes = response.credits;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    async fetchClasses() {
      try {
        const response = await api.MTClassTypes();
        this.classNames = response.class_types;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    commitCondition() {
      const payload = {
        condition: {
          uuid: this.condition.uuid,
          name: this.condition.name,
          unique: this.condition.unique,
        },
        first_visit_comparison: this.timeframeComparison,
        first_visit_value: this.timeframeValue,
        all_first_visits: this.selectionVisit,
        class_names: this.selectedClassNames,
        class_name_exclusion: this.classNameExclusionOption,
        class_name_option: this.classNameType,
        class_instructors: this.selectedClassInstructors,
        class_instructor_exclusion: this.classInstructorExclusionOption,
        class_instructor_option: this.classInstructorType,
        class_times: this.selectedClassTimes,
        class_time_exclusion: this.classTimeExclusionOption,
        class_time_option: this.classTimeType,
        credit_options: this.selectedCreditOptions,
        membership_options: this.selectedMembershipOptions,
        membership_option_exclusion: this.membershipOptionExclusionOption,
        credit_option_exclusion: this.creditOptionExclusionOption,
        payment_option_option: this.paymentOptionType,
        credit_types_checked: this.creditTypeChecked,
        membership_types_checked: this.membershipTypeChecked,
      };

      EventBus.$emit('conditions_selection.commit', payload);
    },
  },
};
</script>
<style lang="scss" scoped>
@import 'src/scss/global/_spacing.scss';
@import 'src/scss/global/_new_main.scss';
.field-container {
  margin-top: 28px;
}
.option-body {
  margin-top: 20px;
}

.card-condition {
  background-color: #ffffff;
  border: solid 1px var(--xpl-color-gray-400);
  box-shadow: none;
  border-radius: 0;
  cursor: auto;
}

.card-condition:hover {
  background-color: #ffffff;
  cursor: auto;
}
.field-step {
  height: 1.5rem;
  width: 1.5rem;
  background-color: $bb-color-blue-v2;
  font-family: $primary-bb-font-family;
  font-size: $base-font-size;
  color: #ffffff;
  border-radius: 50%;
  text-align: center;
  margin: $space-base-inline;
}
.field-title {
  font-family: $primary-bb-font-family;
  font-weight: 700;
  font-size: $base-font-size;
  color: $base-color-black-v2;
  line-height: $loose-medium-line-height;
}

.radio-btn {
  margin-top: $space-extra-tight;
  margin-bottom: $space-extra-tight;
}

.field-label-text {
  display: block;
}
.condition-container {
  background-color: #f4f8fa;
  height: 100%;
  width: 100%;
}

.field-container:last-of-type {
  padding-bottom: 100px;
}
.sidebar-inner {
  height: 100%;
  position: relative;
  padding-top: 0;
  background-color: #f4f8fa;
  padding-left: 2.625rem;
  padding-right: 2.25rem;
  padding-bottom: 0;
  width: 100%;
}
.save-condition-btn {
  width: 729px;
  margin: 16px 12px 16px 12px;
}
.save-condition-container {
  // box-shadow: 0 -6px 7px 0 rgba(0, 0, 0, 0.05);
  padding: 0;
  margin: 0;
  z-index: 1;
}
.condition-banner-style {
  background-color: #f4f8fa !important;
  margin-top: 13px !important;
  padding-bottom: 0;
}

.membership-check {
  margin-top: 24px;
}

.checks {
  font-family: $primary-bb-font-family;
  font-size: 12px;
  line-height: 16px;
  color: #39414a;
  font-weight: 700;
}
</style>
