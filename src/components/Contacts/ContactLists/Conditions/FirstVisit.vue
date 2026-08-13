<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="condition-banner" v-if="!enrollment">Time Frame</div>
    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="fv_timeframe"
          label="Visits around specific dates"
          description="Select before, after, or between static dates. e.g. After July 27th 2018"
          value="absolute"
          :checked="timeframe === 'absolute'"
          @change="setFirstVisitTimeframe"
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
          name="fv_timeframe"
          label="Visits relative to Today"
          description="Select at least, less than, or exactly a number of days ago. This is a moving window of time. e.g. Within the last 10 days."
          value="relative"
          :checked="timeframe === 'relative'"
          @change="setFirstVisitTimeframe"
        />
      </div>

      <div class="options-inner" v-if="timeframe === 'relative'">
        <div class="form-inline">
          Every contact who visited for first time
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
          name="fv_timeframe"
          label="All Time"
          description="See if the contact has met this condition in their entire lifetime"
          value="all"
          :checked="timeframe === 'all'"
          @change="setFirstVisitTimeframe"
        />
      </div>
    </form>

    <div class="condition-banner">Qualifiers</div>

    <form @submit.prevent>
      <div class="form-group">
        <div class="row">
          <ApolloCheckbox v-model="filter_pricing_options">
            First Visit with specific Pricing Options
            <small class="form-text text-muted">
              Isolates the first time a client visited with this specific type
              of purchase.
            </small>
          </ApolloCheckbox>
        </div>
      </div>

      <div class="options-inner" v-if="filter_pricing_options">
        <div class="form-group">
          <label for="pricing_options"
            >Only include first visits with these pricing option(s)</label
          >
          <div class="multiselect-block">
            <ApolloFilterableSelect
              v-model="selected_pricing_options"
              :choices="pricingOptionChoices"
              placeholder="Select Pricing Option(s)"
              value-key="id"
              mode="multi"
            />
          </div>
        </div>
      </div>

      <div class="form-group">
        <div class="row">
          <ApolloCheckbox v-model="filter_classes">
            First Visit with specific type of class
            <small class="form-text text-muted"
              >Isolates the first time a client purchases this specific type of
              purchase.</small
            >
          </ApolloCheckbox>
        </div>
      </div>

      <div class="options-inner" v-if="filter_classes">
        <div class="form-group">
          <label for="pricing_options"
            >Only include first visits with classes</label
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
    </form>

    <div class="condition-banner">Location and Site ID (Optional)</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="fv_misc"
          label="Select all locations and Site IDs"
          :value="false"
          :checked="misc_filtering === false"
          @change="misc_filtering = $event"
        />
      </div>

      <div class="form-group">
        <ApolloRadio
          name="fv_misc"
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
  props: ['locations', 'condition', 'editedRule', 'enrollment', 'cancelProps'],
  components: {
    SidebarFooter,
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
    pricingOptionChoices() {
      return this.pricing_options.map((o) => ({ label: o.name, value: o }));
    },
    classChoices() {
      return this.classes.map((c) => ({ label: c.name, value: c }));
    },
    locationChoices() {
      return (this.locations || []).map((l) => ({
        label: l.location_name,
        value: l,
      }));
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
      misc_filtering: false,
      location: null,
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
      filter_pricing_options: false,
      filter_classes: false,
      first_visit_type: null,
      selected_pricing_options: [],
      pricing_options: [],
      selected_classes: [],
      classes: [],
    };
  },
  created() {
    this.fetchPricingOptions();
    this.fetchClasses();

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
      this.filter_pricing_options = this.editedRule.filter_pricing_options;
      this.filter_classes = this.editedRule.filter_classes;
      this.selected_pricing_options = this.editedRule.pricing_options;
      this.selected_classes = this.editedRule.classes;

      this.misc_filtering = this.editedRule.misc.filtering;
      if (this.misc_filtering) {
        this.location = this.locations.filter(
          (l) => l.location_id === this.editedRule.misc.location
        )[0];
      }
    }
  },
  methods: {
    setFirstVisitTimeframe(value) {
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
        filter_pricing_options: this.filter_pricing_options,
        filter_classes: this.filter_classes,
        pricing_options: this.selected_pricing_options,
        classes: this.selected_classes,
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
