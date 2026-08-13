<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="condition-banner">Options</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="cpe_any_package"
          label="Any Class Package"
          description="Get contacts who have visits remaining on any Class Package."
          :value="true"
          :checked="any_package === true"
          @change="any_package = $event"
        />
      </div>

      <div class="form-group">
        <ApolloRadio
          name="cpe_any_package"
          label="A specific Class Package"
          description="Get contacts who have visits remaining on specific Class Package(s)."
          :value="false"
          :checked="any_package === false"
          @change="any_package = $event"
        />
      </div>

      <div class="options-inner" v-if="!any_package">
        <div class="form-group">
          <label>Select Pricing Option(s)</label>
          <div class="multiselect-block">
            <ApolloSelect
              v-model="selected_packages"
              collapse-tags
              mode="multi"
              filterable
              placeholder="Select Pricing Option(s)"
              style="display: block"
              value-key="name"
              :choices="packageChoices"
            />
          </div>
        </div>
      </div>
    </form>

    <div class="condition-banner">Visits</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="cpe_any_amount"
          label="Any amount of visits remaining after expiration"
          description="Get contacts who have any amount of visits remaining after expiration on the selected Class Package(s)."
          :value="true"
          :checked="any_amount === true"
          @change="any_amount = $event"
        />
      </div>

      <div class="form-group">
        <ApolloRadio
          name="cpe_any_amount"
          label="Specific amount of visits remaining after expiration"
          description="Get contacts who have a specific amount of visits remaining after expiration on the selected Class Package(s)."
          :value="false"
          :checked="any_amount === false"
          @change="any_amount = $event"
        />
      </div>

      <div class="options-inner" v-if="!any_amount">
        Any contact who still has&nbsp;
        <ApolloSelect
          v-model="comparison_amount"
          placeholder="Pick"
          :choices="comparisonAmountChoices"
          style="min-width: 190px"
        />
        &nbsp;
        <input
          type="number"
          v-model.number="amount_start"
          class="form-control"
          :min="comparison_amount === 'between' ? 1 : 0"
          style="display: inline-block; width: 5rem"
          :disabled="!comparison_amount"
        /><span v-if="comparison_amount === 'between'">
          and
          <input
            type="number"
            v-model.number="amount_end"
            class="form-control"
            min="0"
            style="display: inline-block; width: 5rem" /></span
        >&nbsp;visits remaining in the selected package(s).
      </div>
    </form>

    <div class="condition-banner" v-if="!enrollment">Timeframe</div>

    <form @submit.prevent>
      <div class="form-group" v-if="enrollment">
        <ApolloRadio
          name="cpe_timeframe"
          label="Since entering this campaign"
          description="See if the contact has met this condition since entering this auto-campaign"
          value="entering_campaign"
          :checked="timeframe === 'entering_campaign'"
          @change="setClassPackageExpiredTimeframe"
        />
      </div>

      <div class="form-group">
        <ApolloRadio
          name="cpe_timeframe"
          label="Around specific dates"
          description="Select before, after, or between static dates. e.g. After July 27th 2018"
          value="absolute"
          :checked="timeframe === 'absolute'"
          @change="setClassPackageExpiredTimeframe"
        />
      </div>

      <div class="options-inner" v-if="timeframe === 'absolute'">
        <div class="form-inline">
          <label>These visits occured</label>&nbsp;
          <ApolloSelect
            v-model="comparison"
            placeholder="Select a comparison"
            :choices="comparisonChoices"
            style="min-width: 190px"
          />
        </div>

        <div class="dates" v-if="comparison && timeframe === 'absolute'">
          <div class="date">
            <ApolloInputDate
              v-model="dates.start"
              placeholder="Pick a date"
              date-format="m-d-Y"
            />
          </div>
          <span v-if="comparison === 'between'">and</span>
          <div class="date" v-if="comparison === 'between'">
            <ApolloInputDate
              v-model="dates.end"
              placeholder="Pick a date"
              date-format="m-d-Y"
            />
          </div>
        </div>
      </div>

      <div class="form-group">
        <ApolloRadio
          name="cpe_timeframe"
          label="Relative to Today"
          description="Select at least, less than, or exactly a number of days ago. This is a moving window of time. e.g. Within the last 10 days."
          value="relative"
          :checked="timeframe === 'relative'"
          @change="setClassPackageExpiredTimeframe"
        />
      </div>

      <div class="options-inner" v-if="timeframe === 'relative'">
        <div class="form-inline">
          Every contact in the timeframe&nbsp;
          <ApolloSelect
            v-model="comparison"
            placeholder="Select a comparison"
            value-key="value"
            :choices="relativeComparisonChoices"
            style="min-width: 190px"
          />
          &nbsp;
          <input
            type="number"
            name="relative_days"
            v-model.number="relative_days"
            class="form-control"
            min="0"
            style="display: inline-block; width: 5rem"
            :disabled="!comparison"
          />&nbsp; days<span v-if="comparison !== 'within'">&nbsp;ago</span>.
        </div>
      </div>

      <div class="form-group">
        <ApolloRadio
          name="cpe_timeframe"
          label="All Time"
          description="See if the contact has met this condition in their entire lifetime"
          value="all"
          :checked="timeframe === 'all'"
          @change="setClassPackageExpiredTimeframe"
        />
      </div>

      <div class="form-group">
        <ApolloRadio
          name="cpe_timeframe"
          label="Specific Days in the Future"
          description="See if the contact will meet this condition in the future."
          value="future"
          :checked="timeframe === 'future'"
          @change="setClassPackageExpiredTimeframe"
        />
      </div>

      <div class="options-inner" v-if="timeframe === 'future'">
        <div class="form-inline">
          <input
            type="text"
            v-model.number="days_future"
            class="form-control"
            min="0"
            style="display: inline-block; width: 5rem"
          />&nbsp; days in the future
        </div>
      </div>
    </form>

    <SidebarFooter
      :save="saveProps"
      :cancel="cancelProps"
      v-if="$store.getters.featureFlags.newCustomAutomationSegment"
    />
    <div class="form-group" v-else>
      <button
        type="button"
        class="xpl-button xpl-button--primary"
        @click="commitCondition"
      >
        Save this condition
      </button>
    </div>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import SidebarFooter from '@/components/Contacts/ContactLists/Conditions/SidebarComponents/SidebarFooter.vue';

export default {
  props: ['condition', 'editedRule', 'enrollment', 'cancelProps'],
  components: {
    SidebarFooter,
  },
  computed: {
    packageChoices() {
      return this.packages.map((item) => ({
        label: item.name,
        value: item,
      }));
    },
    comparisonAmountChoices() {
      return [
        { label: 'At least', value: 'more' },
        { label: 'Less than', value: 'less' },
        { label: 'Exactly', value: 'exactly' },
        { label: 'Between', value: 'between' },
      ];
    },
    comparisonChoices() {
      return [
        { label: 'After', value: 'after' },
        { label: 'Before', value: 'before' },
        { label: 'Between', value: 'between' },
      ];
    },
    relativeComparisonChoices() {
      return [
        { label: 'At least', value: 'more' },
        { label: 'Within the last', value: 'within' },
        { label: 'Exactly', value: 'exactly' },
      ];
    },
    isTimeframeSelected() {
      switch (this.timeframe) {
        case 'all':
        case 'entering_campaign':
          return true;
        case 'absolute':
          return this.comparison && this.dates.start ? true : false;
        case 'relative':
          return this.relative_days ? true : false;
        case 'future':
          return this.days_future ? true : false;
        default:
          return false;
      }
    },
    isSaveButtonVisible() {
      const isPackageSelected =
        this.any_package || this.selected_packages.length;
      const isAmountSelected = this.any_amount || this.comparison_amount;
      return isPackageSelected && isAmountSelected && this.isTimeframeSelected;
    },
    saveProps() {
      return {
        label: 'Save Condition',
        disabled: !this.isSaveButtonVisible,
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
  },
  data() {
    return {
      days_future: null,
      timeframe: 'all',
      relative_days: null,
      comparison: null,
      selected_packages: [],
      packages: [],
      any_package: true,
      any_amount: true,
      comparison_amount: null,
      dates: {
        start: '',
        end: '',
      },
      amount_start: null,
      amount_end: null,
    };
  },
  created() {
    this.fetchPricingOptionPackages();

    if (this.editedRule) {
      this.any_package = this.editedRule.any_package;
      this.any_amount = this.editedRule.any_amount;
      this.selected_packages = this.editedRule.selected_packages;
      this.amount_start = this.editedRule.amount_start;
      this.amount_end = this.editedRule.amount_end;
      this.timeframe = this.editedRule.timeframe;
      this.days_future = this.editedRule.days_future;
      this.comparison = this.editedRule.comparison;
      this.relative_days = this.editedRule.relative_days;
      this.comparison_amount = this.editedRule.comparison_amount;
      this.dates.start = this.editedRule.start_date;
      this.dates.end = this.editedRule.end_date;
    }
  },
  methods: {
    setClassPackageExpiredTimeframe(value) {
      this.timeframe = value;
      this.comparison = null;
    },
    fetchPricingOptionPackages() {
      api
        .getPricingOptionsPackages()
        .then((response) => {
          this.packages = response.pricing_options;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    commitCondition() {
      const payload = {
        condition: {
          uuid: this.condition.uuid,
          name: this.condition.name,
          unique: this.condition.unique,
        },
        any_package: this.any_package,
        selected_packages: this.selected_packages,
        any_amount: this.any_amount,
        comparison_amount: this.comparison_amount,
        comparison: this.comparison,
        amount_start: this.amount_start,
        amount_end: this.amount_end,
        relative_days: this.relative_days,
        timeframe: this.timeframe,
        days_future: this.days_future,
        start_date: this.dates.start,
        end_date: this.dates.end,
      };

      EventBus.$emit('conditions_selection.commit', payload);
    },
  },
};
</script>
<style lang="scss" scoped>
.form-group {
  margin-top: 1.5rem;
  width: 100%;
}

.dates {
  display: flex;
  align-items: center;
}

.dates span {
  margin-right: 0.5rem;
  margin-left: 0.5rem;
}

button {
  margin-top: 1rem;
}
</style>
