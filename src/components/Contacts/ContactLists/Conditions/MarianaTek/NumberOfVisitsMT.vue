<template>
  <div class="bb-container condition-container">
    <div class="sidebar-inner" style="width: 100%">
      <CountField
        fieldIndex="0"
        title="How Many Visits?"
        fieldStep="1"
        :countOne="countOne"
        @update:countOne="countOne = $event"
        :countTwo="countTwo"
        @update:countTwo="countTwo = $event"
        :selection="selection"
        @update:selection="selection = $event"
        countType="Visits"
        moreThanText="This includes your selection above. (I.e. “At least 3 visits” equals 3 or more visits)"
        lessThanText="This will be lower than your selection (i.e. “Less than 5” equals 0 through 4)"
        betweenText="This includes both the lower and upper selection (I.e “Between 2 and 4 visits” equals 2, 3, or 4 visits)"
        id="11"
        :exactlyMinDefaultVal="0"
      />
      <TimeFrameField
        fieldIndex="1"
        title="When Did These Visits Occur?"
        fieldStep="2"
        :descLabel="'Data limited to the last 2 years'"
        :showLabel="true"
        :selectedOption="timeframeComparison"
        @update:selectedOption="timeframeComparison = $event"
        :valueOne="timeframeValue"
        @update:valueOne="timeframeValue = $event"
        futureLabel="days"
        pastLabel="days ago"
        :hideTimeType="false"
        :goalList="goalList"
        id="22"
      />
      <BooleanField
        fieldIndex="2"
        title="What Types Of Visits Does This Count?"
        fieldStep="3"
        yesText="All visits"
        noText="Specific visits"
        :selection="selectionVisit"
        @update:selection="selectionVisit = $event"
        :showLabel="true"
        descLabel="Options include class name, instructors, class time, payment option, visit status, and visit location"
        :class="[
          'field-spacer-high',
          !selectionVisit ? 'field-spacer-low' : '',
        ]"
        id="33"
      />
      <div v-if="!selectionVisit" class="condition-banner-style">
        Drill Down Options
      </div>
      <MultiSelectField
        v-if="!selectionVisit"
        fieldIndex="3"
        title="Which Class Name(s)?"
        fieldStep="4"
        anyLabel="Any class name(s)"
        specificLabel="Specific class name(s)"
        specificAnyLabel="Any of the following class name(s)"
        specificExclusionLabel="Any except the following"
        :selectedOptions="selectedClassNames"
        @update:selectedOptions="selectedClassNames = $event"
        :specificChoice="classNameType"
        @update:specificChoice="classNameType = $event"
        :exclusionChoice="classNameExclusionOption"
        @update:exclusionChoice="classNameExclusionOption = $event"
        :options="classNames"
        selectKey="id"
        id="44"
      />
      <div class="field-container" v-if="!selectionVisit">
        <div class="card-condition">
          <div class="bb-row">
            <div style="width: 6.25%" class="step-col bb-col">
              <div class="field-step">5</div>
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
                    :showAny="false"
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
                    :showAny="false"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <MultiSelectField
        v-if="!selectionVisit"
        fieldIndex="5"
        title="Which Class Instructor(s)?"
        fieldStep="6"
        anyLabel="Any class instructor"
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
        id="55"
      />
      <MultiSelectField
        v-if="!selectionVisit"
        fieldIndex="6"
        title="Which Class Time(s)?"
        fieldStep="7"
        anyLabel="Any class time"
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
        id="66"
      />
      <MultiSelectField
        v-if="!selectionVisit"
        fieldIndex="7"
        title="Which Visit Status(es)?"
        fieldStep="8"
        anyLabel="Any visit status"
        specificLabel="Specific visit status"
        specificAnyLabel="Any of the following visit statuses"
        specificExclusionLabel="Any except the following"
        :selectedOptions="selectedVisitStatuses"
        @update:selectedOptions="selectedVisitStatuses = $event"
        :specificChoice="visitStatusType"
        @update:specificChoice="visitStatusType = $event"
        :exclusionChoice="visitStatusExclusionOption"
        @update:exclusionChoice="visitStatusExclusionOption = $event"
        :options="visitStatuses"
        selectKey="id"
        id="77"
      />
      <MultiSelectField
        v-if="!selectionVisit"
        fieldIndex="8"
        title="Which Visit Location(s)?"
        fieldStep="9"
        anyLabel="Any location in my account"
        specificLabel="Specific location(s) in my account"
        specificAnyLabel="Any of the following"
        specificExclusionLabel="Any except the following"
        :selectedOptions="selectedLocations"
        @update:selectedOptions="selectedLocations = $event"
        :specificChoice="selectedLocationOption"
        @update:specificChoice="selectedLocationOption = $event"
        :exclusionChoice="exclusionLocationOption"
        @update:exclusionChoice="exclusionLocationOption = $event"
        :options="locations"
        selectKey="id"
        id="99"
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
import CountField from '@/components/Contacts/ContactLists/Conditions/Fields/CountField.vue';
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
    BooleanField,
    TimeFrameField,
    CountField,
    MultiSelectField,
    SelectionField,
    SidebarFooter,
  },
  data() {
    return {
      selection: null,
      countOne: 1,
      countTwo: 2,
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
      locations: [],
      selectedLocationOption: 'any',
      selectedLocations: [],
      exclusionLocationOption: 'any',
      visitStatusType: 'any',
      visitStatusExclusionOption: 'any',
      selectedVisitStatuses: [],
      visitStatuses: [
        { name: 'check in', id: 1 },
        { name: 'class cancelled', id: 2 },
        { name: 'graced cancel', id: 3 },
        { name: 'graced no show', id: 4 },
        { name: 'penalty cancel', id: 5 },
        { name: 'penalty no show', id: 6 },
        { name: 'penalty removed', id: 7 },
        { name: 'pending', id: 8 },
        { name: 'removed', id: 9 },
        { name: 'standard cancel', id: 10 },
      ],
    };
  },
  created() {
    this.fetchInstructors();
    this.fetchClasses();
    this.fetchMemberships();
    this.fetchCredits();
    this.fetchClassTimes();
    this.fetchVisitStatuses();
    this.fetchLocations();

    // Setup watchers for field type changes
    this.setupFieldTypeWatchers();
    if (this.editedRule) {
      this.visitOccurenceDisabled = false;
      this.countOne = this.editedRule.first_bound;
      this.countTwo = this.editedRule.second_bound;
      this.selection = this.editedRule.count_comparison;
      this.timeframeComparison = this.editedRule.first_visit_comparison;
      this.timeframeValue = this.editedRule.first_visit_value;
      this.selectionVisit = this.editedRule.all_first_visits;
      this.selectedClassNames = this.editedRule.class_names;
      console.log(
        '🚀 ~ created ~ this.selectedClassNames:',
        this.selectedClassNames
      );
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
      this.selectedVisitStatuses = this.editedRule.visit_statuses;
      this.visitStatusExclusionOption = this.editedRule.visit_status_exclusion;
      this.visitStatusType = this.editedRule.visit_status_option;
      this.selectedLocations = this.editedRule.visit_locations;
      this.exclusionLocationOption = this.editedRule.visit_location_exclusion;
      this.selectedLocationOption = this.editedRule.visit_location_option;
    }
  },
  computed: {
    showSaveButton() {
      if (!this.selection) {
        return false;
      }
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
        if (this.paymentOptionType === 'specific' && this.creditTypeChecked) {
          if (!this.selectedCreditOptions.length) {
            return false;
          }
        }
        if (
          this.paymentOptionType === 'specific' &&
          this.membershipTypeChecked
        ) {
          if (!this.selectedMembershipOptions.length) {
            return false;
          }
        }
        if (
          this.visitStatusType === 'specific' &&
          !this.selectedVisitStatuses.length
        ) {
          return false;
        }
        if (
          this.selectedLocationOption === 'specific' &&
          !this.selectedLocations.length
        ) {
          return false;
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
    async fetchLocations() {
      try {
        const response = await api.getMTLinkedLocations();
        this.locations = response.locations;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    async fetchClassTimes() {
      /**
       * Asynchronously fetches class times and transforms their data for display.
       *
       * This method retrieves class times from the `api.MTClassTimes()` endpoint,
       * processes the data to convert ISO timestamps into 12-hour time format,
       * and updates the `classTimes` property with the transformed data.
       *
       * @async
       * @function fetchClassTimes
       * @throws {Error} Displays an error toast if the API request fails.
       *
       * @example
       * await fetchClassTimes();
       */
      try {
        const response = await api.MTClassTimes();
        this.classTimes = sortClassTimes(response.class_times);
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },

    async fetchVisitStatuses() {
      try {
        const response = await api.MTVisitStatuses();
        this.visitStatuses = response.visit_statuses;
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
        count_comparison: this.selection,
        first_bound: this.countOne,
        second_bound: this.countTwo,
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
        visit_statuses: this.selectedVisitStatuses,
        visit_status_exclusion: this.visitStatusExclusionOption,
        visit_status_option: this.visitStatusType,
        visit_locations: this.selectedLocations,
        visit_location_exclusion: this.exclusionLocationOption,
        visit_location_option: this.selectedLocationOption,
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
