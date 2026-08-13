<template>
  <div
    :class="{
      'sidebar-inner': true,
      old: !$store.getters.featureFlags.newCustomAutomationSegment,
    }"
  >
    <div class="condition-banner">Visit Details</div>
    <form class="form-inline" @submit.prevent>
      <div class="form-group">
        Any contact who has visited&nbsp;
        <ApolloSelect
          v-model="comparison_visit"
          filterable
          placeholder="Pick"
          :choices="comparisonVisitChoices"
          style="min-width: 190px"
        />
        &nbsp;
        <ApolloInput
          type="number"
          name="visit_number"
          v-model.number="visit_number_start"
          :min="comparison_visit === 'between' ? 1 : 0"
          style="display: inline-block; width: 5rem"
          :disabled="!comparison_visit"
        /><span v-if="comparison_visit === 'between'">
          and
          <ApolloInput
            type="number"
            name="visit_number"
            v-model.number="visit_number_end"
            min="0"
            style="display: inline-block; width: 5rem" /></span
        >&nbsp;times in the timeframe below.
      </div>
    </form>

    <div class="condition-banner">Time Frame</div>
    <form @submit.prevent>
      <div class="form-group" v-if="goalList">
        <ApolloRadio
          name="nt_timeframe"
          label="Since entering this campaign"
          description="Isolates the first time a client purchases this specific type of purchase."
          value="entering_campaign"
          :checked="timeframe === 'entering_campaign'"
          @change="setNumberVisitsTimeframe"
        />
      </div>

      <div class="form-group">
        <ApolloRadio
          name="nt_timeframe"
          label="Visits around specific dates"
          description="Select before, after, or between static dates. e.g. After July 27th 2018"
          value="absolute"
          :checked="timeframe === 'absolute'"
          @change="setNumberVisitsTimeframe"
        />
      </div>

      <div class="options-inner" v-if="timeframe === 'absolute'">
        <div class="form-group" style="display: flex; align-items: center">
          These visits occured &nbsp;
          <ApolloSelect
            v-model="comparison_date"
            filterable
            placeholder="Pick"
            :choices="comparisonDateChoices"
            style="min-width: 190px"
          />
        </div>

        <div class="dates" v-if="comparison_date && timeframe === 'absolute'">
          <div class="date">
            <ApolloInputDate
              v-model="dates.start"
              placeholder="Pick a date"
              date-format="m-d-Y"
            />
          </div>
          <span v-if="comparison_date === 'between'">&nbsp;and&nbsp;</span>
          <div class="date" v-if="comparison_date === 'between'">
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
          name="nt_timeframe"
          label="Visits relative to Today"
          description="Select at least, less than, or exactly a number of days ago. This is a moving window of time. e.g. Within the last 10 days."
          value="relative"
          :checked="timeframe === 'relative'"
          @change="setNumberVisitsTimeframe"
        />
      </div>

      <div class="options-inner" v-if="timeframe === 'relative'">
        <div class="form-group">
          Every contact who visited &nbsp;
          <ApolloSelect
            v-model="comparison_date"
            filterable
            placeholder="Pick"
            :choices="comparisonNumberChoices"
            style="min-width: 190px"
          />
          <ApolloInput type="number" v-model.number="relative_days" min="0" />
          days<span v-if="comparison_date !== 'within'"> ago</span>.
        </div>
      </div>

      <div class="alert">
        <div><ApolloIcon icon="circle-info" /></div>
        <div>
          <div class="header">
            For all time (milestone) visits use the Milestone Conditon
          </div>
          <div class="body">
            To make it easier to understand this condition, we have decided to
            make all time visits, or “milestone” visits in a separate condition.
          </div>
        </div>
      </div>
    </form>

    <div class="condition-banner">Qualifiers</div>

    <form @submit.prevent>
      <div class="form-group">
        <div class="row">
          <ApolloCheckbox v-model="visit_type.pricing_options">
            Only include visits with specific Pricing Option(s)
            <small class="form-text text-muted"
              >This will only include visits that use any of the pricing options
              below.
            </small>
          </ApolloCheckbox>
        </div>
      </div>

      <div class="options-inner" v-if="visit_type.pricing_options">
        <div class="form-group">
          <label for="pricing_options"
            >Only include visits with these Pricing Options</label
          >
          <div class="multiselect-block">
            <ApolloSelect
              v-model="selected_pricing_options"
              collapse-tags
              mode="multi"
              filterable
              placeholder="Select Pricing Option(s)"
              style="display: block"
              value-key="id"
              :choices="pricingOptionChoices"
            />
            <ApolloToggle
              v-model="invert_pricing_options"
              active-text="Filter on everything but the selected Pricing Options"
            />
          </div>
        </div>
      </div>

      <div class="form-group">
        <div class="row">
          <ApolloCheckbox v-model="visit_type.classes">
            Only include visits with specific Classes
            <small class="form-text text-muted"
              >This will only include visits that use any of the classes or
              appointment types below.
            </small>
          </ApolloCheckbox>
        </div>
      </div>

      <div class="options-inner" v-if="visit_type.classes">
        <div class="form-group">
          <label for="pricing_options"
            >Only include visits with specific Classes</label
          >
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
      </div>

      <div class="form-group">
        <div class="row">
          <ApolloCheckbox v-model="visit_type.staffes">
            Only include visits with specific Staff
            <small class="form-text text-muted"
              >This will only include visits that are with any of the staff
              below.
            </small>
          </ApolloCheckbox>
        </div>
      </div>

      <div class="options-inner" v-if="visit_type.staffes">
        <div class="form-group">
          <label for="pricing_options"
            >Only include visits with specific Staff</label
          >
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
      </div>
    </form>

    <div class="condition-banner">Location and Site ID (Optional)</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="nt_misc"
          label="Select all locations and Site IDs"
          :value="false"
          :checked="misc_filtering === false"
          @change="misc_filtering = $event"
        />
      </div>

      <div class="form-group">
        <ApolloRadio
          name="nt_misc"
          label="Select specific locations or Site IDs"
          :value="true"
          :checked="misc_filtering === true"
          @change="misc_filtering = $event"
        />
      </div>
      <div class="options-inner" v-if="misc_filtering">
        <div class="form-group">
          <label class="form-control-label">Location</label>
          <div class="multiselect-block">
            <ApolloSelect
              v-model="location"
              :choices="locationChoices"
              placeholder="All Locations"
              value-key="location_id"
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
    <form @submit.prevent v-else>
      <div class="form-group">
        <button
          type="button"
          class="xpl-button xpl-button--primary"
          @click="commitCondition"
          :disabled="!comparison_visit || !timeframe"
        >
          Save this condition
        </button>
      </div>
    </form>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';
import SidebarFooter from '@/components/Contacts/ContactLists/Conditions/SidebarComponents/SidebarFooter.vue';

export default {
  props: ['locations', 'condition', 'editedRule', 'goalList', 'cancelProps'],
  components: {
    SidebarFooter,
  },
  computed: {
    comparisonVisitChoices() {
      return this.comparisons_visit.map((c) => ({
        label: c.label,
        value: c.value,
      }));
    },
    comparisonDateChoices() {
      return this.comparisons_date.map((c) => ({
        label: c.label,
        value: c.value,
      }));
    },
    comparisonNumberChoices() {
      return this.comparisons_number.map((c) => ({
        label: c.label,
        value: c.value,
      }));
    },
    pricingOptionChoices() {
      return this.pricing_options.map((opt) => ({
        label: opt.name,
        value: opt,
      }));
    },
    classChoices() {
      return this.classes.map((c) => ({ label: c.name, value: c }));
    },
    staffChoices() {
      return this.staffes.map((s) => ({ label: s.staff_name, value: s }));
    },
    locationChoices() {
      return (this.locations || []).map((l) => ({
        label: l.location_name,
        value: l,
      }));
    },
    isSaveButtonDisabled() {
      const hasMissingComparisonOrTimeframe =
        !this.comparison_visit || !this.timeframe;
      const hasMiscFilterWithoutLocation =
        this.misc_filtering && !this.location;
      const hasAbsoluteTimeframeWithoutRequiredData =
        this.timeframe === 'absolute' &&
        (!this.dates?.start || !this.comparison_visit);
      const hasRelativeTimeframeWithInvalidData =
        this.timeframe === 'relative' &&
        (this.relative_days < 0 || !this.comparison_date);

      return (
        hasMissingComparisonOrTimeframe ||
        hasMiscFilterWithoutLocation ||
        hasAbsoluteTimeframeWithoutRequiredData ||
        hasRelativeTimeframeWithInvalidData
      );
    },
    saveProps() {
      return {
        label: 'Save Condition',
        isVisible: true,
        disabled: this.$store.getters.featureFlags
          .newCustomAutomationButtonVisibility
          ? this.isSaveButtonDisabled
          : !this.comparison_visit || !this.timeframe,
        onClick: this.commitCondition,
      };
    },
  },
  data() {
    return {
      misc_filtering: false,
      location: null,
      relative_days: 0,
      visit_number_start: 1,
      visit_number_end: 2,
      timeframe: null,
      comparison_visit: null,
      comparison_date: null,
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
      comparisons_visit: [
        {
          label: 'At least',
          value: 'more',
        },
        {
          label: 'Less than',
          value: 'less',
        },
        {
          label: 'Exactly',
          value: 'exactly',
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
      visit_type: {
        pricing_options: false,
        classes: false,
        staffes: false,
      },
      selected_pricing_options: [],
      invert_pricing_options: false,
      pricing_options: [],
      classes: [],
      selected_classes: [],
      staffes: [],
      selected_staffes: [],
    };
  },
  created() {
    this.fetchPricingOptions();
    this.fetchClasses();
    this.fetchStaffes();

    if (this.editedRule) {
      this.timeframe = this.editedRule.timeframe;
      this.visit_number_start = this.editedRule.visit_number_start;
      this.visit_number_end = this.editedRule.visit_number_end;
      this.relative_days = this.editedRule.relative_days;
      this.comparison_date = this.editedRule.comparison_date;
      this.comparison_visit = this.editedRule.comparison_visit;

      this.dates.start = this.editedRule.start_date;
      this.dates.end = this.editedRule.end_date;

      this.visit_type = {
        pricing_options:
          this.editedRule.visit_type?.includes('pricing_options') ?? false,
        classes: this.editedRule.visit_type?.includes('classes') ?? false,
        staffes: this.editedRule.visit_type?.includes('staffes') ?? false,
      };

      this.selected_pricing_options = this.editedRule.pricing_options;
      this.invert_pricing_options = this.editedRule.invert_pricing_options;
      this.selected_classes = this.editedRule.classes;
      this.selected_staffes = this.editedRule.staffes;

      this.misc_filtering = this.editedRule.misc.filtering;
      if (this.misc_filtering) {
        this.location = this.locations.filter(
          (l) => l.location_id === this.editedRule.misc.location
        )[0];
      }
    }
  },
  watch: {
    locations(newVal) {
      if (this.misc_filtering) {
        this.location = newVal.filter(
          (l) => l.location_id === this.editedRule.misc.location
        )[0];
      }
    },
  },
  methods: {
    setNumberVisitsTimeframe(value) {
      this.timeframe = value;
      if (value === 'entering_campaign') {
        this.comparison_date = null;
        return;
      }
      if (value === 'absolute') {
        this.comparison_date = null;
        this.relative_days = 0;
        return;
      }
      if (value === 'relative') {
        this.comparison_date = null;
      }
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
    commitCondition() {
      const payload = {
        condition: {
          uuid: this.condition.uuid,
          name: this.condition.name,
          unique: this.condition.unique,
        },
        timeframe: this.timeframe,
        visit_number_start: this.visit_number_start,
        visit_number_end: this.visit_number_end,
        relative_days: this.relative_days,
        comparison_date: this.comparison_date,
        comparison_visit: this.comparison_visit,
        start_date: this.dates.start,
        end_date: this.dates.end,
        invert_pricing_options: this.invert_pricing_options,
        visit_type: Object.keys(this.visit_type).filter(
          (key) => this.visit_type[key]
        ),
        pricing_options: this.selected_pricing_options,
        classes: this.selected_classes,
        staffes: this.selected_staffes,
        misc: {
          filtering: this.misc_filtering,
          location: this.location ? this.location.location_id : null,
          site_id: null,
        },
      };

      EventBus.$emit('conditions_selection.commit', payload);
    },
  },
};
</script>
<style lang="scss" scoped>
.sidebar-inner {
  width: 100%;
  &.old {
    position: relative;
  }
}
form .form-group {
  margin-top: 1.5rem;
  width: 100%;
}

form .form-group:first-child {
  margin-top: 0;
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

.alert {
  margin-top: 1.875rem;
  display: flex;
  justify-content: flex-start;
  align-items: flex-start;
  padding: 0.75rem;
  background-color: #f3f7f9;
  border-radius: 6px;
}

.alert :deep(xpl-icon) {
  color: #afbcca;
}

.alert .header {
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1rem;
  color: #1d364b;
}

.alert .body {
  margin-top: 0.3125rem;
  font-size: 0.75rem;
  line-height: 1rem;
  color: #1d364b;
}
</style>
