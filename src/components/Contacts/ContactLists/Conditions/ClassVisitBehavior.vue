<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="condition-banner">Behavior</div>

    <form @submit.prevent>
      <div class="form-group">
        <label>Choose the status of the visit</label>
        <div class="multiselect-block">
          <ApolloFilterableSelect
            v-model="status"
            :choices="statusChoices"
            placeholder="Select a behavior"
            value-key="value"
            mode="multi"
          />
        </div>
      </div>
    </form>

    <div class="condition-banner">Has / Has Not</div>
    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="class_visit_visited"
          :label="visitedHasLabel"
          description="Get contacts who meet the visit behavior you set below"
          :value="true"
          :checked="visited === true"
          @change="visited = $event"
        />
      </div>
      <div class="form-group">
        <ApolloRadio
          name="class_visit_visited"
          :label="visitedHasNotLabel"
          description="Get contacts who do not have the visit behavior you set below"
          :value="false"
          :checked="visited === false"
          @change="visited = $event"
        />
      </div>
    </form>

    <div class="condition-banner">Time Frame</div>
    <form @submit.prevent>
      <div class="form-group" v-if="enrollment">
        <ApolloRadio
          name="class_visit_timeframe"
          label="Since entering this campaign"
          description="See if the contact has met this condition since entering this auto-campaign"
          value="entering_campaign"
          :checked="timeframe === 'entering_campaign'"
          @change="setClassVisitTimeframe"
        />
      </div>

      <div class="form-group">
        <ApolloRadio
          name="class_visit_timeframe"
          label="Around specific dates"
          description="Select before, after, or between static dates. e.g. After July 27th 2018"
          value="absolute"
          :checked="timeframe === 'absolute'"
          @change="setClassVisitTimeframe"
        />
      </div>

      <div class="options-inner" v-if="timeframe === 'absolute'">
        <div class="form-inline">
          <label>These visits occured</label>&nbsp;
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
            <ApolloInputDate
              v-model="dates.start"
              placeholder="Pick a date"
              date-format="m-d-Y"
            />
          </div>
          <span v-if="comparison.value === 'between'">and</span>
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
          name="class_visit_timeframe"
          label="Relative to Today"
          description="Select at least, less than, or exactly a number of days ago. This is a moving window of time. e.g. Within the last 10 days."
          value="relative"
          :checked="timeframe === 'relative'"
          @change="setClassVisitTimeframe"
        />
      </div>

      <div class="options-inner" v-if="timeframe === 'relative'">
        <div class="form-inline">
          Every contact who
          <span v-for="(st, index) in status" :key="st">
            {{ st }} <span v-if="index !== status.length - 1">or</span>
          </span>
          in the timeframe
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
          name="class_visit_timeframe"
          label="All Time"
          description="See if the contact has met this condition in their entire lifetime"
          value="all"
          :checked="timeframe === 'all'"
          @change="setClassVisitTimeframe"
        />
      </div>
    </form>

    <div class="condition-banner">Details</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="class_visit_filtering"
          :label="filterAnyClassLabel"
          description="Get contacts who have any visit"
          value="all"
          :checked="filtering === 'all'"
          @change="filtering = $event"
        />
      </div>

      <div class="form-group">
        <ApolloRadio
          name="class_visit_filtering"
          :label="filterSpecificClassLabel"
          description="Get contacts who have a specific type of visit with the following details"
          value="specific"
          :checked="filtering === 'specific'"
          @change="filtering = $event"
        />
      </div>

      <div class="options-inner" v-if="filtering === 'specific'">
        <div class="form-group">
          <label for="classes">Class Name</label>
          <div class="multiselect-block">
            <ApolloFilterableSelect
              v-model="selected_classes"
              :choices="classChoices"
              placeholder="Select Classes"
              value-key="name"
              mode="multi"
            />
          </div>
        </div>

        <div class="form-group">
          <label>Pricing Options</label>
          <div class="multiselect-block">
            <ApolloFilterableSelect
              v-model="selected_pricing_options"
              :choices="pricingOptionChoices"
              placeholder="Select Pricing Options"
              value-key="id"
              mode="multi"
            />
          </div>
        </div>

        <div class="form-group">
          <label for="staffes">Staff Name</label>
          <div class="multiselect-block">
            <ApolloFilterableSelect
              v-model="selected_staffes"
              :choices="staffChoices"
              placeholder="Select Staff"
              value-key="staff_name"
              mode="multi"
            />
          </div>
        </div>

        <div class="form-group">
          <label for="staffes">Between these times of day</label>
          <div class="dates">
            <div class="multiselect-block">
              <ApolloFilterableSelect
                v-model="selected_time_start"
                :choices="timeChoices"
                placeholder="Start"
                value-key="value"
                style="max-width: 8rem; min-width: 8rem; width: 8rem"
              />
            </div>
            <div class="multiselect-block">
              <ApolloFilterableSelect
                v-model="selected_time_end"
                :choices="timeChoices"
                placeholder="End"
                value-key="value"
                style="max-width: 8rem; min-width: 8rem; width: 8rem"
              />
            </div>
          </div>
        </div>
      </div>
    </form>

    <SidebarFooter
      :save="saveProps"
      :cancel="cancelProps"
      v-if="
        $store.getters.featureFlags.newCustomAutomationSegment && !!cancelProps
      "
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
  props: ['condition', 'editedRule', 'enrollment', 'goalList', 'cancelProps'],
  components: {
    SidebarFooter,
  },
  computed: {
    statusChoices() {
      return this.available_statuses.map((s) => ({
        label: s,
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
    classChoices() {
      return this.classes.map((c) => ({ label: c.name, value: c }));
    },
    pricingOptionChoices() {
      return this.pricing_options.map((o) => ({ label: o.name, value: o }));
    },
    staffChoices() {
      return this.staffes.map((s) => ({ label: s.staff_name, value: s }));
    },
    timeChoices() {
      return this.available_times.map((t) => ({
        label:
          typeof t === 'object' && t !== null
            ? t.time || t.label || String(t)
            : String(t),
        value: t,
      }));
    },
    saveProps() {
      return {
        label: 'Save Condition',
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
    statusListText() {
      if (!this.status || !this.status.length) return '';
      return this.status.map((s) => this.formatVisitStatus(s)).join(' or ');
    },
    visitedHasLabel() {
      return this.statusListText
        ? `Has been marked as ${this.statusListText}`
        : 'Has been marked as';
    },
    visitedHasNotLabel() {
      return this.statusListText
        ? `Has not been marked as ${this.statusListText}`
        : 'Has not been marked as';
    },
    filterAnyClassLabel() {
      return this.statusListText
        ? `Contact marked as ${this.statusListText} for any class`
        : 'Contact marked as for any class';
    },
    filterSpecificClassLabel() {
      return this.statusListText
        ? `Contact marked as ${this.statusListText} for a specific class type`
        : 'Contact marked as for a specific class type';
    },
  },
  data() {
    return {
      pricing_options: [],
      selected_pricing_options: [],
      filtering: 'all',
      status: null,
      available_statuses: [],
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
      selected_classes: [],
      classes: [],
      available_times: [],
      selected_time_start: null,
      selected_time_end: null,
    };
  },
  created() {
    this.fetchPricingOptions();
    this.fetchClasses();
    this.fetchStaffes();
    this.fetchClassTimes();

    if (this.editedRule) {
      this.status = this.editedRule.status;
      this.visited = this.editedRule.visited;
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
      this.filtering = this.editedRule.filtering;
      this.selected_classes = this.editedRule.classes;
      this.selected_staffes = this.editedRule.staffes;
      this.selected_time_start = this.editedRule.start_time;
      this.selected_time_end = this.editedRule.end_time;
      this.selected_pricing_options = this.editedRule.pricing_options;
    }
  },
  methods: {
    formatVisitStatus(item) {
      if (item == null) return '';
      if (
        typeof item === 'string' ||
        typeof item === 'number' ||
        typeof item === 'boolean'
      ) {
        return String(item);
      }
      if (typeof item === 'object') {
        if (item.name != null) return String(item.name);
        if (item.label != null) return String(item.label);
        if (item.status != null) return String(item.status);
        if (
          item.value != null &&
          (typeof item.value === 'string' || typeof item.value === 'number')
        ) {
          return String(item.value);
        }
      }
      return String(item);
    },
    setClassVisitTimeframe(value) {
      this.timeframe = value;
      this.comparison = null;
    },
    fetchPricingOptions() {
      api
        .getPricingOptions()
        .then((response) => {
          this.pricing_options = response.pricing_options;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchClasses() {
      api
        .getClasses()
        .then((response) => {
          this.classes = response.classes;
          this.available_statuses = response.statuses;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchStaffes() {
      api
        .getStaffNames()
        .then((response) => {
          this.staffes = response.staff_names;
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
        status: this.status,
        visited: this.visited,
        timeframe: this.timeframe,
        relative_days: this.relative_days,
        comparison: this.comparison ? this.comparison.value : null,
        start_date: this.dates.start,
        end_date: this.dates.end,
        filtering: this.filtering,
        classes: this.selected_classes,
        staffes: this.selected_staffes,
        start_time: this.selected_time_start,
        end_time: this.selected_time_end,
        pricing_options: this.selected_pricing_options,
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

.dates div {
  margin-right: 0.5rem;
}

.dates div:last-child {
  margin-right: 0;
}

button {
  margin-top: 1rem;
}

.see-more {
  cursor: pointer;
}
</style>
