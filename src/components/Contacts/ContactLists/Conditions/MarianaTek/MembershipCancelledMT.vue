<template>
  <div class="bb-container condition-container">
    <div class="sidebar-inner" style="width: 100%">
      <TimeFrameField
        fieldIndex="0"
        title="When Was The Membership Cancelled?"
        fieldStep="1"
        :selectedOption="cancellationTimeFrameComparison"
        @update:selectedOption="cancellationTimeFrameComparison = $event"
        :valueOne="cancellationTimeFrameValue"
        @update:valueOne="cancellationTimeFrameValue = $event"
        pastLabel="days ago"
        :hidePast="false"
        :hideFuture="true"
        :hideTimeType="false"
        :goalList="goalList"
        id="22"
      />
      <BooleanField
        fieldIndex="1"
        title="Which Memberships?"
        fieldStep="2"
        yesText="All memberships"
        noText="Specific memberships"
        :selection="selectionMembershipType"
        @update:selection="selectionMembershipType = $event"
        :showLabel="true"
        descLabel="Options include type, status and start date"
        id="23"
      />
      <div v-if="!selectionMembershipType" class="condition-banner-style">
        Drill Down Options
      </div>
      <MultiSelectField
        v-if="!selectionMembershipType"
        fieldIndex="2"
        title="Which Membership Type?"
        fieldStep="3"
        anyLabel="Any membership type"
        specificLabel="Specific membership type(s)"
        specificAnyLabel="Any of the following membership type"
        specificExclusionLabel="Any except the following"
        :selectedOptions="selectedMembershipTypes"
        @update:selectedOptions="selectedMembershipTypes = $event"
        :specificChoice="membershipType"
        @update:specificChoice="membershipType = $event"
        :exclusionChoice="membershipTypeExclusionOption"
        @update:exclusionChoice="membershipTypeExclusionOption = $event"
        :options="membershipTypes"
        selectKey="id"
        id="452"
      />
      <MultiSelectField
        v-if="!selectionMembershipType"
        fieldIndex="3"
        title="Which Membership Status?"
        fieldStep="4"
        anyLabel="Any membership status"
        specificLabel="Specific membership status(es)"
        specificAnyLabel="Any of the following membership statuses"
        specificExclusionLabel="Any except the following"
        :selectedOptions="selectedMembershipStatuses"
        @update:selectedOptions="selectedMembershipStatuses = $event"
        :specificChoice="membershipStatusType"
        @update:specificChoice="membershipStatusType = $event"
        :exclusionChoice="membershipStatusExclusionOption"
        @update:exclusionChoice="membershipStatusExclusionOption = $event"
        :options="membershipStatuses"
        selectKey="id"
        id="455"
      />
      <TimeFrameField
        v-if="!selectionMembershipType"
        fieldIndex="4"
        title="When Did They Start Their Membership?"
        fieldStep="5"
        :selectedOption="membershipStartTimeFrameComparison"
        @update:selectedOption="membershipStartTimeFrameComparison = $event"
        :valueOne="membershipStartTimeFrameValue"
        @update:valueOne="membershipStartTimeFrameValue = $event"
        pastLabel="days ago"
        :hidePast="false"
        :hideFuture="true"
        :hideTimeType="false"
        :goalList="goalList"
        id="27"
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
import TimeFrameField from '@/components/Contacts/ContactLists/Conditions/Fields/TimeFrameField.vue';
import SidebarFooter from '@/components/Contacts/ContactLists/Conditions/SidebarComponents/SidebarFooter.vue';
import EventBus from '@/event-bus';
import clearOptionsMixin from '../mixins/clearOptionsMixin';

export default {
  props: ['condition', 'editedRule', 'goalList', 'cancelProps'],
  mixins: [clearOptionsMixin],
  components: {
    BooleanField,
    TimeFrameField,
    MultiSelectField,
    SidebarFooter,
  },
  data() {
    return {
      cancellationTimeFrameComparison: null,
      cancellationTimeFrameValue: 1,
      selectionMembershipType: true,
      membershipType: 'any',
      membershipTypeExclusionOption: 'any',
      selectedMembershipTypes: [],
      membershipTypes: [],
      expandedMembershipStatuses: false,
      membershipStatusType: 'any',
      membershipStatusExclusionOption: 'any',
      selectedMembershipStatuses: [],
      membershipStatuses: [],
      membershipStartTimeFrameComparison: null,
      membershipStartTimeFrameValue: 1,
    };
  },
  created() {
    this.fetchMemberships();
    this.fetchMembershipStatuses();

    // Setup watchers for field type changes
    this.setupFieldTypeWatchers();

    if (this.editedRule) {
      this.cancellationTimeFrameComparison =
        this.editedRule.cancellation_comparison;
      this.cancellationTimeFrameValue = this.editedRule.cancellation_value;
      this.selectionMembershipType = this.editedRule.all_memberships;
      this.selectedMembershipTypes = this.editedRule.membership_types;
      this.membershipTypeExclusionOption =
        this.editedRule.membership_type_exclusion;
      this.membershipType = this.editedRule.membership_type_option;
      this.selectedMembershipStatuses = this.editedRule.membership_statuses;
      this.membershipStatusExclusionOption =
        this.editedRule.membership_status_exclusion;
      this.membershipStatusType = this.editedRule.membership_status_option;
      this.membershipStartTimeFrameComparison =
        this.editedRule.membership_start_comparison;
      this.membershipStartTimeFrameValue =
        this.editedRule.membership_start_value;
    }
  },

  watch: {
    membershipStatusType(newValue) {
      if (
        newValue === 'any' &&
        this.$store.getters.featureFlags.autoClearConditionOptions
      ) {
        // Clear all membership status related fields when switching to "Any membership status"
        this.selectedMembershipStatuses = [];
        this.membershipStatusExclusionOption = 'any';
      }
    },
  },
  computed: {
    showSaveButton() {
      if (!this.cancellationTimeFrameComparison) {
        return false;
      }
      if (
        (this.cancellationTimeFrameComparison === 'before' ||
          this.cancellationTimeFrameComparison === 'after' ||
          this.cancellationTimeFrameComparison === 'between' ||
          this.cancellationTimeFrameComparison === 'specificDate') &&
        Number.isInteger(this.cancellationTimeFrameValue)
      ) {
        return false;
      }

      if (
        this.cancellationTimeFrameComparison === 'between' &&
        !this.cancellationTimeFrameValue.length
      ) {
        return false;
      }
      if (!this.selectionMembershipType) {
        if (
          this.membershipType === 'specific' &&
          !this.selectedMembershipTypes.length
        ) {
          return false;
        }

        if (
          this.membershipStatusType === 'specific' &&
          !this.selectedMembershipStatuses.length
        ) {
          return false;
        }

        if (!this.membershipStartTimeFrameComparison) {
          return false;
        }
        if (
          (this.membershipStartTimeFrameComparison === 'before' ||
            this.membershipStartTimeFrameComparison === 'after' ||
            this.timeframeComparison === 'between' ||
            this.membershipStartTimeFrameComparison === 'specificDate') &&
          Number.isInteger(this.membershipStartTimeFrameValue)
        ) {
          return false;
        }

        if (
          this.membershipStartTimeFrameComparison === 'between' &&
          !this.membershipStartTimeFrameValue.length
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
    async fetchMemberships() {
      try {
        const response = await api.getMTMemberships();
        this.membershipTypes = response.memberships;
      } catch (err) {
        this.$message({ type: 'error', message: err });
      }
    },
    async fetchMembershipStatuses() {
      try {
        const response = await api.MTMembershipStatuses();
        this.membershipStatuses = response.membership_statuses;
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
        cancellation_comparison: this.cancellationTimeFrameComparison,
        cancellation_value: this.cancellationTimeFrameValue,
        all_memberships: this.selectionMembershipType,
        membership_types: this.selectedMembershipTypes,
        membership_type_exclusion: this.membershipTypeExclusionOption,
        membership_type_option: this.membershipType,
        membership_statuses: this.selectedMembershipStatuses,
        membership_status_exclusion: this.membershipStatusExclusionOption,
        membership_status_option: this.membershipStatusType,
        membership_start_comparison: this.membershipStartTimeFrameComparison,
        membership_start_value: this.membershipStartTimeFrameValue,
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
</style>
