<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="condition-banner">Behavior</div>

    <form @submit.prevent>
      <div class="form-group">
        <label>Choose the type of behavior</label>
        <div class="multiselect-block">
          <ApolloSelect
            v-model="status"
            :choices="statusChoices"
            placeholder="Select a behavior"
          />
        </div>
      </div>
    </form>

    <div class="condition-banner">Has / Has Not</div>
    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="eb_visited"
          :label="`Has ${enrollmentStatusDisplay || ''}`.trim()"
          description="Get contacts who meet the enrollment behavior you set below"
          :value="true"
          :checked="visited === true"
          @change="visited = $event"
        />
      </div>
      <div class="form-group">
        <ApolloRadio
          name="eb_visited"
          :label="`Has Not ${enrollmentStatusDisplay || ''}`.trim()"
          description="Get contacts who do not meet the enrollment behavior you set below"
          :value="false"
          :checked="visited === false"
          @change="visited = $event"
        />
      </div>
    </form>

    <div class="condition-banner" v-if="!enrollment">Time Frame</div>
    <form @submit.prevent v-if="!enrollment">
      <div class="form-group">
        <ApolloRadio
          name="eb_timeframe"
          label="Around specific dates"
          description="Select before, after, or between static dates. e.g. After July 27th 2018"
          value="absolute"
          :checked="timeframe === 'absolute'"
          @change="setEnrollmentBehaviorTimeframe"
        />
      </div>

      <div class="options-inner" v-if="timeframe === 'absolute'">
        <div class="form-group">
          <label>These visits occured</label>
          <ApolloSelect
            v-model="comparison"
            :choices="comparisonDateChoices"
            placeholder="Select a comparison"
            value-key="value"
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
          name="eb_timeframe"
          label="Relative to Today"
          description="Select at least, less than, or exactly a number of days ago. This is a moving window of time. e.g. Within the last 10 days."
          value="relative"
          :checked="timeframe === 'relative'"
          @change="setEnrollmentBehaviorTimeframe"
        />
      </div>

      <div class="options-inner" v-if="timeframe === 'relative'">
        <div class="form-group">
          Every contact who {{ status }} for first time
          <ApolloSelect
            v-model="comparison"
            :choices="comparisonNumberChoices"
            placeholder="Select a comparison"
            value-key="value"
          />
          <input
            type="number"
            name="relative_days"
            v-model.number="relative_days"
            class="form-control"
            min="0"
            style="display: inline-block; width: 5rem"
          />
          days<span v-if="comparison && comparison.value !== 'within'">
            ago</span
          >.
        </div>
      </div>

      <div class="form-group">
        <ApolloRadio
          name="eb_timeframe"
          label="All Time"
          description="Select at least, less than, or exactly a number of days ago. This is a moving window of time. e.g. Within the last 10 days."
          value="all"
          :checked="timeframe === 'all'"
          @change="setEnrollmentBehaviorTimeframe"
        />
      </div>
    </form>

    <div class="condition-banner">Details</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="eb_filtering"
          :label="
            `Contact is marked as ${enrollmentStatusDisplay || ''} for any enrollment`.trim()
          "
          description="Add a contact to this list when they make any purchase in the time frame for this condition."
          value="all"
          :checked="filtering === 'all'"
          @change="filtering = $event"
        />
      </div>

      <div class="form-group">
        <ApolloRadio
          name="eb_filtering"
          :label="
            `Contact is marked as ${enrollmentStatusDisplay || ''} for a specific enrollment`.trim()
          "
          description="Add a contact to this list when they make a purchase with the following details in the time frame for this condition."
          value="specific"
          :checked="filtering === 'specific'"
          @change="filtering = $event"
        />
      </div>

      <div class="options-inner" v-if="filtering === 'specific'">
        <div class="form-group">
          <label>Enrollment Name</label>
          <div class="multiselect-block">
            <ApolloFilterableSelect
              v-model="selected_classes"
              :choices="enrollmentChoices"
              placeholder="Select Enrollments"
              value-key="name"
              mode="multi"
            />
          </div>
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
    enrollmentStatusDisplay() {
      const s = this.status;
      if (s == null || s === '') {
        return '';
      }
      if (typeof s === 'string' || typeof s === 'number') {
        return String(s);
      }
      if (typeof s === 'object') {
        if (s.label != null) {
          return String(s.label);
        }
        if (s.name != null) {
          return String(s.name);
        }
        return String(s);
      }
      return String(s);
    },
    statusChoices() {
      return this.available_statuses.map((s) => ({
        label: typeof s === 'string' ? s : s.label || s.name || String(s),
        value: s,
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
    enrollmentChoices() {
      return this.enrollments.map((e) => ({ label: e.name, value: e }));
    },
    saveProps() {
      return {
        label: 'Save Condition',
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
  },
  data() {
    return {
      filtering: null,
      status: null,
      available_statuses: [],
      see_more: false,
      visited: true,
      relative_days: 0,
      timeframe: 'all',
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
      dates: {
        start: '',
        end: '',
      },
      first_visit_type: null,
      selected_staffes: [],
      staffes: [],
      selected_enrollments: [],
      enrollments: [],
      pricing_options: [],
      selected_pricing_options: [],
      available_times: [],
      selected_times: [],
    };
  },
  created() {
    this.fetchEnrollments();
    this.fetchClassTimes();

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

      this.dates.start = this.editedRule.start_date;
      this.dates.end = this.editedRule.end_date;
      this.first_visit_type = this.editedRule.first_visit_type;
      this.selected_pricing_options = this.editedRule.pricing_options;
      this.selected_enrollments = this.editedRule.enrollments;
    }
  },
  methods: {
    setEnrollmentBehaviorTimeframe(value) {
      this.timeframe = value;
      this.comparison = null;
    },
    fetchEnrollments() {
      api
        .getEnrollments()
        .then((response) => {
          this.enrollments = response.enrollments;
          this.available_statuses = response.statuses;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchClassTimes() {
      api
        .getClassTimes()
        .then((response) => {
          this.available_times = response.class_times;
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
        timeframe: this.timeframe,
        relative_days: this.relative_days,
        comparison: this.comparison ? this.comparison.value : null,
        start_date: this.dates.start,
        end_date: this.dates.end,
        first_visit_type: this.first_visit_type,
        pricing_options: this.selected_pricing_options,
        enrollments: this.selected_enrollments,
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

.see-more {
  cursor: pointer;
}
</style>
