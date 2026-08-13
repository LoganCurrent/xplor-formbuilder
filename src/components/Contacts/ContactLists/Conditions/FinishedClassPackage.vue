<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="condition-banner">Options</div>

    <form @submit.prevent>
      <div class="form-group">
        <label>Select Package(s)</label>
        <div class="multiselect-block">
          <ApolloSelect
            v-model="selected_packages"
            mode="multi"
            filterable
            collapse-tags
            placeholder="Packages"
            value-key="name"
            style="width: 100%"
            :choices="packageChoices"
          />
        </div>
      </div>
    </form>

    <div class="condition-banner">Timeframe</div>

    <form @submit.prevent>
      <div class="form-group" v-if="goalList">
        <ApolloRadio
          name="fcp_timeframe"
          label="Since entering this campaign"
          description="See if the contact has met this condition since entering this auto-campaign"
          value="entering_campaign"
          :checked="timeframe === 'entering_campaign'"
          @change="setFinishedClassPackageTimeframe"
        />
      </div>

      <div class="form-group">
        <ApolloRadio
          name="fcp_timeframe"
          label="Finished packages around specific dates"
          description="Select before, after, or between static dates. e.g. After July 27th 2018"
          value="absolute"
          :checked="timeframe === 'absolute'"
          @change="setFinishedClassPackageTimeframe"
        />
      </div>

      <div class="options-inner" v-if="timeframe === 'absolute'">
        <div class="form-inline">
          <label>Packages were finished</label>
          &nbsp;
          <ApolloSelect
            v-model="comparison"
            :choices="comparisonDateChoices"
            placeholder="Select a comparison"
            value-key="value"
            style="min-width: 13rem; width: 13rem; max-width: 13rem"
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
          <span v-if="comparison.value === 'between'">&nbsp;and&nbsp;</span>
          <div class="date" v-if="comparison.value === 'between'">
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
          name="fcp_timeframe"
          label="Finished packages relative to the current date"
          description="Select at least, less than, or exactly a number of days ago. This is a moving window of time. e.g. Within the last 10 days"
          value="relative"
          :checked="timeframe === 'relative'"
          @change="setFinishedClassPackageTimeframe"
        />
      </div>

      <div class="options-inner" v-if="timeframe === 'relative'">
        <div class="form-inline">
          Every contact who finished a package
          <ApolloSelect
            v-model="comparison"
            :choices="comparisonNumberChoices"
            placeholder="Select a comparison"
            value-key="value"
            style="min-width: 13rem; width: 13rem; max-width: 13rem"
          />&nbsp;
          <input
            type="number"
            name="relative_days"
            v-model.number="relative_days"
            class="form-control"
            min="0"
            style="display: inline-block; width: 5rem"
          />&nbsp; days<span v-if="comparison && comparison.value !== 'within'"
            >&nbsp;ago</span
          >.
        </div>
      </div>

      <div class="form-group">
        <ApolloRadio
          name="fcp_timeframe"
          label="All time"
          description="See if the contact has met this condition in their entire lifetime"
          value="all"
          :checked="timeframe === 'all'"
          @change="setFinishedClassPackageTimeframe"
        />
      </div>
    </form>

    <div class="condition-banner">Options</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="fcp_amount_time"
          label="Finished classes in any amount of time"
          description="Get contacts who used all of their visits in the selected Class Package(s) in any amount of time."
          :value="true"
          :checked="any_timeframe === true"
          @change="any_timeframe = $event"
        />
      </div>

      <div class="form-group">
        <ApolloRadio
          name="fcp_amount_time"
          label="Finished classes in a specific amount of time"
          description="Get contacts who used all of their visits in the selected Class Package(s) in a specific amount of time."
          :value="false"
          :checked="any_timeframe === false"
          @change="any_timeframe = $event"
        />
      </div>

      <div class="options-inner" v-if="!any_timeframe">
        Contacts who finished their Class Package(s) in&nbsp;
        <ApolloChoicelist
          v-model="timeframe_type"
          name="timeframe_type"
          :choices="[
            { label: 'Less than', value: 'less' },
            { label: 'Exactly', value: 'exactly' },
            { label: 'More than', value: 'more' },
          ]"
        />
        <div>
          <ApolloInput
            type="number"
            v-model.number="days"
            placeholder="1"
            style="display: inline-block"
            min="0"
          />&nbsp;days.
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
        :disabled="!any_timeframe && (days === null || days < 0 || days === '')"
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
  props: ['condition', 'editedRule', 'enrollment', 'goalList', 'cancelProps'],
  components: {
    SidebarFooter,
  },
  computed: {
    packageChoices() {
      return this.packages.map((pkg) => ({
        label: pkg.name,
        value: pkg,
      }));
    },
    comparisonDateChoices() {
      return this.comparisons_date.map((c) => ({ label: c.label, value: c }));
    },
    comparisonNumberChoices() {
      return this.comparisons_number.map((c) => ({
        label: c.label,
        value: c,
      }));
    },
    saveProps() {
      return {
        label: 'Save Condition',
        disabled:
          !this.any_timeframe &&
          (this.days === null || this.days < 0 || this.days === ''),
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
  },
  data() {
    return {
      timeframe_type: 'exactly',
      selected_packages: [],
      packages: [],
      any_package: true,
      any_timeframe: true,
      days: null,
      timeframe: 'all',
      comparison: null,
      relative_days: 0,
      comparisons_date: [
        {
          label: 'After',
          value: 'after',
        },
        {
          label: 'Before',
          value: 'before',
        },
        {
          label: 'Between',
          value: 'between',
        },
      ],
      comparisons_number: [
        {
          label: 'At least',
          value: 'more',
        },
        {
          label: 'Within the last',
          value: 'within',
        },
        {
          label: 'Exactly',
          value: 'exactly',
        },
      ],
      dates: {
        start: '',
        end: '',
      },
    };
  },
  created() {
    this.fetchPricingOptionPackages();

    if (this.editedRule) {
      this.any_package = this.editedRule.any_package;
      this.any_timeframe = this.editedRule.any_timeframe;
      this.selected_packages = this.editedRule.selected_packages;
      this.days = this.editedRule.days;
      this.timeframe_type = this.editedRule.timeframe_type;

      this.timeframe = this.editedRule.timeframe;

      if (this.timeframe === 'relative') {
        this.comparison = this.comparisons_number.filter(
          (c) => c.value === this.editedRule.comparison
        )[0];
      }
      if (this.timeframe === 'absolute') {
        this.comparison = this.comparisons_date.filter(
          (c) => c.value === this.editedRule.comparison
        )[0];
      }

      this.relative_days = this.editedRule.relative_days;
      this.dates.start = this.editedRule.start_date;
      this.dates.end = this.editedRule.end_date;
    }
  },
  methods: {
    setFinishedClassPackageTimeframe(value) {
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
        any_timeframe: this.any_timeframe,
        timeframe_type: this.timeframe_type,
        days: this.days,
        timeframe: this.timeframe,
        relative_days: this.relative_days,
        comparison: this.comparison ? this.comparison.value : null,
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
