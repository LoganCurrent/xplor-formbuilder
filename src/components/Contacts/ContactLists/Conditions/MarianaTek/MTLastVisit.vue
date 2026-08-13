<template>
  <div class="bb-container condition-container">
    <div class="sidebar-inner" style="width: 100%">
      <BooleanField
        fieldIndex="0"
        title="What Are You Looking For?"
        fieldStep="1"
        yesText="Customer's last visit only"
        noText="Customer’s Last Interaction (at least one visit or at least one purchase meets the criteria)"
        :selection="visitOnly"
        @update:selection="visitOnly = $event"
        :showLabel="false"
        descLabel=""
        id="33"
      />
      <TimeFrameField
        fieldIndex="1"
        title="When Was Their Last Visit Or Interaction?"
        fieldStep="2"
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
        fieldIndex="2"
        title="Was Their Last Visit Any Type Or A Specific Type?"
        fieldStep="3"
        yesText="All visit types"
        noText="Specific type of visits"
        :selection="includeAllVisits"
        @update:selection="includeAllVisits = $event"
        :showLabel="true"
        descLabel="Options include payment option and location"
        id="42"
      />
      <div v-if="!includeAllVisits" class="condition-banner-style">
        Drill Down Options
      </div>
      <div class="field-container" v-if="!includeAllVisits">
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
        v-if="!includeAllVisits"
        fieldIndex="4"
        title="Where Was Their Last Visit Or Interaction?"
        fieldStep="5"
        anyLabel="Any location in my account"
        specificLabel="Specific location(s) in my account"
        specificAnyLabel="Any of the following locations"
        specificExclusionLabel="Any except the following"
        :selectedOptions="selectedHomeLocations"
        @update:selectedOptions="selectedHomeLocations = $event"
        :specificChoice="selectedHomeOption"
        @update:specificChoice="selectedHomeOption = $event"
        :exclusionChoice="exclusionHomeOption"
        @update:exclusionChoice="exclusionHomeOption = $event"
        :options="options"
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
        >
      </span>
    </div>
  </div>
</template>
<script>
import * as api from '@/api';
import BooleanField from '@/components/Contacts/ContactLists/Conditions/Fields/BooleanField.vue';
import MultiSelectField from '@/components/Contacts/ContactLists/Conditions/Fields/MultiSelectField.vue';
import SelectionField from '@/components/Contacts/ContactLists/Conditions/Fields/SelectionField.vue';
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
    SelectionField,
    SidebarFooter,
  },
  data() {
    return {
      options: [],
      visitOnly: true,
      includeAllVisits: true,
      exclusionOption: 'any',
      selectedHomeOption: 'any',
      selectedHomeLocations: [],
      exclusionHomeOption: 'any',
      timeframeComparison: null,
      timeframeValue: 1,
      specificPaymentOptions: 'any',
      creditTypeChecked: false,
      membershipTypeChecked: false,
      creditTypes: [],
      membershipTypes: [],
      paymentOptionType: 'any',
      creditOptionExclusionOption: 'any',
      membershipOptionExclusionOption: 'any',
      selectedCreditOptions: [],
      selectedMembershipOptions: [],
    };
  },
  created() {
    this.fetchLocations();
    this.fetchMemberships();
    this.fetchCredits();

    // Setup watchers for field type changes
    this.setupFieldTypeWatchers();
    if (this.editedRule) {
      this.currentlyOpen = null;

      this.visitOnly = this.editedRule.visit_only;
      this.includeAllVisits = this.editedRule.include_all_visits;
      this.exclusionOption = this.editedRule.exclusion_option;
      this.selectedHomeOption = this.editedRule.selected_home_option;
      this.selectedHomeLocations = this.editedRule.selected_home_locations;
      this.exclusionHomeOption = this.editedRule.selected_home_exclusion;
      this.timeframeComparison = this.editedRule.timeframe_comparison;
      if (this.editedRule.timeframe_comparison === 'sinceEntering') {
        this.timeframeComparison = 'allTime';
      }
      this.timeframeValue = this.editedRule.timeframe_value;
      this.paymentOptionType = this.editedRule.payment_option_option;
      this.creditTypeChecked = this.editedRule.credit_types_checked;
      this.membershipTypeChecked = this.editedRule.membership_types_checked;
      this.selectedMembershipOptions = this.editedRule.membership_options;
      this.selectedCreditOptions = this.editedRule.credit_options;
      this.creditOptionExclusionOption =
        this.editedRule.credit_option_exclusion;
      this.membershipOptionExclusionOption =
        this.editedRule.membership_option_exclusion;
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

      if (!this.includeAllVisits) {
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

        if (
          this.selectedHomeOption === 'specific' &&
          (!this.selectedHomeLocations.length || !this.exclusionHomeOption)
        ) {
          return false;
        }
      }
      return true;
    },
    saveProps() {
      return {
        label: 'Save Condition',
        isVisible: true,
        disabled: !this.showSaveButton,
        onClick: this.commitCondition,
      };
    },
  },
  methods: {
    async fetchLocations() {
      try {
        const response = await api.getMTLinkedLocations();
        this.options = response.locations;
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
    commitCondition() {
      const payload = {
        condition: {
          uuid: this.condition.uuid,
          name: this.condition.name,
          unique: this.condition.unique,
        },
        visit_only: this.visitOnly,
        include_all_visits: this.includeAllVisits,
        exclusion_option: this.exclusionOption,
        selected_home_option: this.selectedHomeOption,
        selected_home_locations: this.selectedHomeLocations,
        selected_home_exclusion: this.exclusionHomeOption,
        timeframe_comparison: this.timeframeComparison,
        timeframe_value: this.timeframeValue,
        payment_option_option: this.paymentOptionType,
        credit_types_checked: this.creditTypeChecked,
        membership_types_checked: this.membershipTypeChecked,
        credit_options: this.selectedCreditOptions,
        membership_options: this.selectedMembershipOptions,
        membership_option_exclusion: this.membershipOptionExclusionOption,
        credit_option_exclusion: this.creditOptionExclusionOption,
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
