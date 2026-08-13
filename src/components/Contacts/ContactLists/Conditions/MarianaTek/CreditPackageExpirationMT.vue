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
        :goalList="null"
        id="22"
      />
      <BooleanField
        fieldIndex="1"
        title="Which Credit Package(s)?"
        fieldStep="2"
        yesText="All credit packages"
        noText="Specific types of credit packages"
        :selection="selectionCredit"
        @update:selection="selectionCredit = $event"
        :showLabel="true"
        descLabel="Options include credit type and classes remaining"
        id="23"
      />
      <div v-if="!selectionCredit" class="condition-banner-style">
        Drill Down Options
      </div>
      <MultiSelectField
        v-if="!selectionCredit"
        fieldIndex="2"
        title="Which Credit Package?"
        fieldStep="3"
        anyLabel="Any credit package "
        specificLabel="Specific credit package(s)"
        specificAnyLabel="Any of the following credit packages"
        specificExclusionLabel="Any except the following"
        :selectedOptions="selectedPackages"
        @update:selectedOptions="selectedPackages = $event"
        :specificChoice="specificCreditPackages"
        @update:specificChoice="specificCreditPackages = $event"
        :exclusionChoice="packageExclusionOption"
        @update:exclusionChoice="packageExclusionOption = $event"
        :options="creditPackages?.credits || creditPackages || []"
        selectKey="id"
        id="452"
      />
      <CountField
        v-if="!selectionCredit"
        fieldIndex="3"
        title="How Many Classes Were Left When it Expired?"
        fieldStep="4"
        :countOne="classesLeftCountOne"
        @update:countOne="classesLeftCountOne = $event"
        :countTwo="classesLeftCountTwo"
        @update:countTwo="classesLeftCountTwo = $event"
        :selection="classesLeftSelection"
        @update:selection="classesLeftSelection = $event"
        countType="Classes"
        moreThanText="This includes your selection above. (I.e. “At least 3 classes equals 3 or more classes))"
        lessThanText="This is lower than your selection (i.e. “Less than 5” equals 0 through 4)"
        betweenText="This includes both selections (I.e “Between 2 and 4 classes equals 2, 3, or 4 classes)"
        id="14"
      />
    </div>
    <SidebarFooter
      :save="saveProps"
      :cancel="cancelProps"
      v-if="$store.getters.featureFlags.newCustomAutomationSegment"
    />
    <div
      v-if="
        showSaveBtn && !$store.getters.featureFlags.newCustomAutomationSegment
      "
      class="save-condition-container"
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
import TimeFrameField from '@/components/Contacts/ContactLists/Conditions/Fields/TimeFrameField.vue';
import EventBus from '@/event-bus';
import SidebarFooter from '../SidebarComponents/SidebarFooter.vue';
import clearOptionsMixin from '../mixins/clearOptionsMixin';

export default {
  props: ['condition', 'editedRule', 'goalList', 'cancelProps'],
  mixins: [clearOptionsMixin],
  components: {
    TimeFrameField,
    MultiSelectField,
    BooleanField,
    CountField,
    SidebarFooter,
  },
  data() {
    return {
      classesLeftSelection: null,
      classesLeftCountOne: 1,
      classesLeftCountTwo: 2,
      selectionCredit: true,
      specificCreditPackages: 'any',
      packageExclusionOption: 'any',
      selectedPackages: [],
      creditPackages: [],
      expirationTimeFrameComparison: null,
      expirationTimeFrameValue: 1,
    };
  },

  computed: {
    showSaveBtn() {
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

      if (!this.selectionCredit) {
        if (
          this.specificCreditPackages === 'specific' &&
          !this.selectedPackages.length
        ) {
          return false;
        }

        if (!this.classesLeftSelection) {
          return false;
        }
      }
      return true;
    },
    saveProps() {
      return {
        label: 'Save Condition',
        disabled: !this.showSaveBtn,
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
  },
  created() {
    this.fetchCreditPackages();

    // Setup watchers for field type changes
    this.setupFieldTypeWatchers();
    if (this.editedRule) {
      this.expirationTimeFrameComparison =
        this.editedRule.expiration_comparison;
      if (this.editedRule.expiration_comparison === 'sinceEntering') {
        this.expirationTimeFrameComparison = 'allTime';
      }
      this.expirationTimeFrameValue = this.editedRule.expiration_value;

      this.selectionCredit = this.editedRule.all_credit_packages;

      this.selectedPackages = this.editedRule.credit_packages;
      this.packageExclusionOption = this.editedRule.credit_package_exclusion;
      this.specificCreditPackages = this.editedRule.credit_package_option;

      this.classesLeftSelection = this.editedRule.finish_comparison;
      this.classesLeftCountOne = this.editedRule.finish_first_bound;
      this.classesLeftCountTwo = this.editedRule.finish_second_bound;
    }
  },
  methods: {
    async fetchCreditPackages() {
      try {
        this.creditPackages = await api.MTCreditsWithoutClassPass();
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
        all_credit_packages: this.selectionCredit,
        credit_packages: this.selectedPackages,
        credit_package_exclusion: this.packageExclusionOption,
        credit_package_option: this.specificCreditPackages,
        finish_comparison: this.classesLeftSelection,
        finish_first_bound: this.classesLeftCountOne,
        finish_second_bound: this.classesLeftCountTwo,
      };

      EventBus.$emit('conditions_selection.commit', payload);
    },
  },
};
</script>
<style lang="scss" scoped>
@import 'src/scss/global/_spacing.scss';
@import 'src/scss/global/_new_main.scss';

.footer {
  position: fixed;
}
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
