<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="condition-banner" v-if="!enrollment">Event Qualifier</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="future_reservation"
          label="Has a Future Reservation"
          description="Isolates contacts who have a reservation in the future."
          :value="true"
          :checked="future_reservation === true"
          @change="future_reservation = $event"
        />
      </div>
      <div class="form-group">
        <ApolloRadio
          name="future_reservation"
          label="Does not have a Future Reservation"
          description="Isolates contacts who have not made a reservation in the future."
          :value="false"
          :checked="future_reservation === false"
          @change="future_reservation = $event"
        />
      </div>
    </form>

    <div class="condition-banner" v-if="!enrollment">Time Frame</div>
    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="timeframe_future_res"
          label="How far in the future"
          description="Select how many days ahead should we look at. We can only look up to 30 days in the future."
          value="relative_future"
          :checked="timeframe === 'relative_future'"
          @change="setFutureReservationTimeframe"
        />
      </div>

      <div class="options-inner" v-if="timeframe === 'relative_future'">
        <div class="form-inline">
          Every contact who made a reservation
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
            min="1"
            max="30"
            style="display: inline-block; width: 5rem"
            :disabled="!comparison"
          />&nbsp; days<span v-if="comparison && comparison.value !== 'more'"
            >&nbsp;from now</span
          >.
        </div>
        <div class="small text-danger" v-if="relative_days > 30">
          We can only look up to 30 days in the future.
        </div>
      </div>
    </form>

    <div class="condition-banner">Qualifiers</div>

    <form @submit.prevent>
      <div class="form-group">
        <div class="row">
          <ApolloCheckbox v-model="filter_pricing_options">
            Future Reservation with specific Pricing Options
            <small class="form-text text-muted"
              >Isolates future reservations with this specific type of pricing
              option(s).</small
            >
          </ApolloCheckbox>
        </div>
      </div>

      <div class="options-inner" v-if="filter_pricing_options">
        <div class="form-group">
          <label for="pricing_options"
            >Only include future reservations with these pricing
            option(s)</label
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
            Future Reservation with specific type of class
            <small class="form-text text-muted"
              >Isolates future reservations with this specific type of
              class.</small
            >
          </ApolloCheckbox>
        </div>
      </div>

      <div class="options-inner" v-if="filter_classes">
        <div class="form-group">
          <label for="pricing_options"
            >Only include future reservations with these classes</label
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
          name="misc_filtering"
          label="Select all locations and Site IDs"
          :value="false"
          :checked="misc_filtering === false"
          @change="misc_filtering = $event"
        />
      </div>
      <div class="form-group">
        <ApolloRadio
          name="misc_filtering"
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
    <div class="form-group" v-else>
      <button
        type="button"
        class="xpl-button xpl-button--primary"
        @click="commitCondition"
        :disabled="relative_days > 30"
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
    comparisonNumberFutureChoices() {
      return this.comparisons_number_future.map((c) => ({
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
    isSaveButtonDisabled() {
      const hasExcessiveRelativeDaysOrNoComparison =
        this.relative_days > 30 || !this.comparison;
      const hasPricingFilterWithoutSelection =
        this.filter_pricing_options && !this.selected_pricing_options?.length;
      const hasClassFilterWithoutSelection =
        this.filter_classes && !this.selected_classes?.length;
      const hasMiscFilterWithoutLocation =
        this.misc_filtering && !this.location;

      return (
        hasExcessiveRelativeDaysOrNoComparison ||
        hasPricingFilterWithoutSelection ||
        hasClassFilterWithoutSelection ||
        hasMiscFilterWithoutLocation
      );
    },

    saveProps() {
      return {
        label: 'Save Condition',
        disabled: this.$store.getters.featureFlags
          .newCustomAutomationButtonVisibility
          ? this.isSaveButtonDisabled
          : this.relative_days > 30,
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
  },
  data() {
    return {
      future_reservation: true,
      misc_filtering: false,
      location: null,
      relative_days: 0,
      timeframe: 'relative_future',
      comparison: null,
      comparisons_number_future: [
        {
          label: 'Within the next',
          value: 'more',
        },
        {
          label: 'Exactly',
          value: 'exactly',
        },
      ],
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

      if (this.timeframe === 'relative_future') {
        this.comparison = this.comparisons_number_future.filter(
          (c) => c.value === this.editedRule.comparison
        )[0];
      }

      this.filter_pricing_options = this.editedRule.filter_pricing_options;
      this.filter_classes = this.editedRule.filter_classes;
      this.selected_pricing_options = this.editedRule.pricing_options;
      this.selected_classes = this.editedRule.classes;

      this.future_reservation = this.editedRule.future_reservation;

      this.misc_filtering = this.editedRule.misc.filtering;
      if (this.misc_filtering) {
        this.location = this.locations.filter(
          (l) => l.location_id === this.editedRule.misc.location
        )[0];
      }
    }
  },
  methods: {
    setFutureReservationTimeframe(value) {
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
        future_reservation: this.future_reservation,
        timeframe: this.timeframe,
        relative_days: this.relative_days,
        comparison: this.comparison ? this.comparison.value : null,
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
