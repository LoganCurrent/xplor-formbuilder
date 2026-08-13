<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="condition-banner">Event Qualifier</div>

    <form @submit.prevent>
      <div class="form-group" v-if="!enrollment">
        <ApolloRadio
          name="timeframe"
          label="Static dates"
          value="absolute"
          :checked="timeframe === 'absolute'"
          @change="onTimeframeChange"
          description="Select before, after, or between static dates. e.g. After July 27th 2018"
        />
      </div>

      <div class="options-inner" v-if="timeframe === 'absolute'">
        <div class="form-inline">
          <label>Contacts who have their birthdays</label>&nbsp;
          <ApolloSelect
            v-model="comparison"
            :choices="comparisonDateChoices"
            placeholder="Select a comparison"
            value-key="value"
            style="max-width: 13rem; min-width: 13rem; width: 13rem"
          />
        </div>

        <div class="dates" v-if="comparison && timeframe === 'absolute'">
          <div class="date">
            <ApolloSelect
              v-model="dates.start_month"
              :choices="monthChoices"
              placeholder="Month"
              style="min-width: 8rem; margin: 0.5rem"
            />
            <ApolloSelect
              v-model="dates.start_day"
              :choices="dayChoices"
              placeholder="Day"
              style="min-width: 5rem; margin: 0.5rem"
            />
          </div>
          <span v-if="comparison.value === 'between'">&nbsp;and&nbsp;</span>
          <div class="date" v-if="comparison.value === 'between'">
            <ApolloSelect
              v-model="dates.end_month"
              :choices="monthChoices"
              placeholder="Month"
              style="min-width: 8rem; margin: 0.5rem"
            />
            <ApolloSelect
              v-model="dates.end_day"
              :choices="dayChoices"
              placeholder="Day"
              style="min-width: 5rem; margin: 0.5rem"
            />
          </div>
        </div>
      </div>

      <div class="form-group" v-if="!enrollment">
        <ApolloRadio
          name="timeframe"
          label="Relative to today"
          value="relative"
          :checked="timeframe === 'relative'"
          @change="onTimeframeChange"
          description="Select at least, less than, or exactly a number of days ago. This is a moving window of time. e.g. Within the last 10 days."
        />
      </div>

      <div class="options-inner" v-if="timeframe === 'relative'">
        <div class="form-inline">
          Every contact who had their birthday&nbsp;
          <ApolloSelect
            v-model="comparison"
            :choices="comparisonNumberChoices"
            placeholder="Select a comparison"
            value-key="value"
            style="max-width: 13rem; min-width: 13rem; width: 13rem"
          />&nbsp;
          <input
            type="number"
            name="relative_days"
            v-model.number="relative_days"
            class="form-control"
            min="0"
            style="display: inline-block; width: 5rem"
            :disabled="!comparison"
          />&nbsp; days<span v-if="comparison && comparison.value !== 'within'"
            >&nbsp;ago</span
          >.
        </div>
      </div>

      <div class="form-group">
        <ApolloRadio
          name="timeframe"
          label="In the future"
          value="relative_future"
          :checked="timeframe === 'relative_future'"
          @change="onTimeframeChange"
          description="Select at least, less than, or exactly a number of days ago. This is a moving window of time. e.g. Within the last 10 days."
        />
      </div>

      <div class="options-inner" v-if="timeframe === 'relative_future'">
        <div class="form-inline">
          Every contact who has their birthday&nbsp;
          <ApolloSelect
            v-model="comparison"
            :choices="comparisonNumberFutureChoices"
            placeholder="Select a comparison"
            value-key="value"
            style="max-width: 13rem; min-width: 13rem; width: 13rem"
          />&nbsp;
          <input
            type="number"
            name="relative_days"
            v-model.number="relative_days"
            class="form-control"
            min="0"
            style="display: inline-block; width: 5rem"
            :disabled="!comparison"
          />&nbsp; days from now.
        </div>
      </div>
    </form>

    <SidebarFooter
      :save="saveProps"
      :cancel="cancelProps"
      v-if="
        $store.getters.featureFlags.newCustomAutomationSegment && cancelProps
      "
    />
    <div class="form-group" v-else>
      <button
        type="button"
        class="xpl-button xpl-button--primary"
        @click="commitCondition"
        :disabled="!comparison"
      >
        Save this condition
      </button>
    </div>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import SidebarFooter from '@/components/Contacts/ContactLists/Conditions/SidebarComponents/SidebarFooter.vue';

export default {
  props: ['condition', 'editedRule', 'enrollment', 'cancelProps'],
  components: {
    SidebarFooter,
  },
  data() {
    return {
      timeframe: 'relative_future',
      relative_days: 0,
      comparison: null,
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
      comparisons_number_future: [
        {
          label: 'At least',
          value: 'more',
        },
        {
          label: 'Exactly',
          value: 'exactly',
        },
      ],
      dates: {
        start_day: '',
        start_month: '',
        end_day: '',
        end_month: '',
      },
    };
  },
  created() {
    if (this.editedRule) {
      this.timeframe = this.editedRule.timeframe;
      this.relative_days = this.editedRule.relative_days;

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
      if (this.timeframe === 'relative_future') {
        this.comparison = this.comparisons_number_future.filter(
          (c) => c.value === this.editedRule.comparison
        )[0];
      }

      this.dates.start_day = this.editedRule.start_date_day;
      this.dates.start_month = this.editedRule.start_date_month;
      this.dates.end_day = this.editedRule.end_date_day;
      this.dates.end_month = this.editedRule.end_date_month;
    }
  },
  computed: {
    comparisonDateChoices() {
      return this.comparisons_date.map((c) => ({ label: c.label, value: c }));
    },
    comparisonNumberChoices() {
      return this.comparisons_number.map((c) => ({
        label: c.label,
        value: c,
      }));
    },
    comparisonNumberFutureChoices() {
      return this.comparisons_number_future.map((c) => ({
        label: c.label,
        value: c,
      }));
    },
    monthChoices() {
      return [
        'Jan',
        'Feb',
        'Mar',
        'Apr',
        'May',
        'Jun',
        'Jul',
        'Aug',
        'Sep',
        'Oct',
        'Nov',
        'Dec',
      ].map((m) => ({ label: m, value: m }));
    },
    dayChoices() {
      return Array.from({ length: 31 }, (_, i) => i + 1).map((d) => ({
        label: String(d),
        value: d,
      }));
    },
    saveProps() {
      return {
        label: 'Save Condition',
        disabled: !this.comparison || this.relative_days < 0,
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
  },
  methods: {
    onTimeframeChange(value) {
      this.timeframe = value;
      this.comparison = null;
    },
    commitCondition() {
      const payload = {
        condition: {
          uuid: this.condition.uuid,
          name: this.condition.name,
          unique: this.condition.unique,
        },
        timeframe: this.timeframe,
        relative_days: this.relative_days,
        comparison: this.comparison ? this.comparison.value : null,
        start_date_day: this.dates.start_day,
        start_date_month: this.dates.start_month,
        end_date_day: this.dates.end_day,
        end_date_month: this.dates.end_month,
      };

      EventBus.$emit('conditions_selection.commit', payload);
    },
  },
};
</script>
<style lang="scss" scoped>
.sidebar-inner {
  padding-bottom: 5rem;
  min-height: 70vh;
}
.form-group {
  margin-top: 1.5rem;
  width: 100%;
}

.dates {
  display: flex;
  align-items: center;
}

.dates .date {
  display: flex;
}

.dates span {
  margin-right: 0.5rem;
  margin-left: 0.5rem;
}

button {
  margin-top: 1rem;
}

.row {
  margin-right: 0;
  margin-left: 0;
  flex-wrap: nowrap;
}
</style>
