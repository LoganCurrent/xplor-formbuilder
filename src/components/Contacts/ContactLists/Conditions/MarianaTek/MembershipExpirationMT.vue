<template>
  <div class="bb-container condition-container">
    <div class="sidebar-inner" style="width: 100%">
      <TimeFrameField
        fieldIndex="0"
        title="When Was The Expiration Date?"
        fieldStep="1"
        :selectedOption="expirationTimeFrameComparison"
        @update:selectedOption="expirationTimeFrameComparison = $event"
        :valueOne="expirationTimeFrameValue"
        @update:valueOne="expirationTimeFrameValue = $event"
        pastLabel="days ago"
        :hidePast="false"
        :hideFuture="true"
        :hideTimeType="false"
        :goalList="goalList"
        id="22"
      />
      <BooleanField
        fieldIndex="1"
        title="Which Membership(s)?"
        fieldStep="2"
        yesText="All memberships"
        noText="Specific memberships"
        :selection="selectionMembershipType"
        @update:selection="selectionMembershipType = $event"
        :showLabel="true"
        descLabel="Options include membership type"
        id="23"
      />
      <div v-if="!selectionMembershipType" class="condition-banner-style">
        Drill Down Options
      </div>
      <MultiSelectField
        v-if="!selectionMembershipType"
        fieldIndex="2"
        title="Which Type Of Membership(s)?"
        fieldStep="3"
        anyLabel="Any membership "
        specificLabel="Select membership(s)"
        specificAnyLabel="Any of the following memberships"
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
    MultiSelectField,
    SidebarFooter,
    TimeFrameField,
  },
  data() {
    return {
      expirationTimeFrameComparison: null,
      expirationTimeFrameValue: 1,
      selectionMembershipType: true,
      expandedMembershipTypes: false,
      membershipType: 'any',
      membershipTypeExclusionOption: 'any',
      selectedMembershipTypes: [],
      membershipTypes: [],
    };
  },
  created() {
    this.fetchMemberships();

    // Setup watchers for field type changes
    this.setupFieldTypeWatchers();
    if (this.editedRule) {
      this.expirationTimeFrameComparison =
        this.editedRule.expiration_comparison;
      this.expirationTimeFrameValue = this.editedRule.expiration_value;
      this.selectionMembershipType = this.editedRule.all_memberships;
      this.selectedMembershipTypes = this.editedRule.membership_types;
      this.membershipTypeExclusionOption =
        this.editedRule.membership_type_exclusion;
      this.membershipType = this.editedRule.membership_type_option;
    }
  },
  computed: {
    showSaveButton() {
      if (!this.expirationTimeFrameComparison) {
        return false;
      }
      if (
        (this.expirationTimeFrameComparison === 'before' ||
          this.expirationTimeFrameComparison === 'after' ||
          this.expirationTimeFrameComparison === 'between' ||
          this.expirationTimeFrameComparison === 'specificDate') &&
        Number.isInteger(this.expirationTimeFrameValue)
      ) {
        return false;
      }

      if (
        this.expirationTimeFrameComparison === 'between' &&
        !this.expirationTimeFrameValue.length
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
    commitCondition() {
      const payload = {
        condition: {
          uuid: this.condition.uuid,
          name: this.condition.name,
          unique: this.condition.unique,
        },
        expiration_comparison: this.expirationTimeFrameComparison,
        expiration_value: this.expirationTimeFrameValue,
        all_memberships: this.selectionMembershipType,
        membership_types: this.selectedMembershipTypes,
        membership_type_exclusion: this.membershipTypeExclusionOption,
        membership_type_option: this.membershipType,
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
