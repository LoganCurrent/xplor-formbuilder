<template>
  <div
    :class="{
      'sidebar-inner': true,
      old: !$store.getters.featureFlags.newCustomAutomationSegment,
    }"
  >
    <div class="condition-banner">Purchased or Activated</div>
    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="fpu_purchase_activated"
          label="Purchase Only"
          description="This will only look for the event purchased"
          value="purchase"
          :checked="purchase_activated === 'purchase'"
          @change="purchase_activated = $event"
        />
      </div>
      <div class="form-group">
        <ApolloRadio
          name="fpu_purchase_activated"
          label="Purchased and Activated"
          description="This will look for all contacts who have purchased and then visited using the same pricing option"
          value="activation"
          :checked="purchase_activated === 'activation'"
          @change="purchase_activated = $event"
        />
      </div>
    </form>

    <div class="condition-banner">Purchase Details</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="fpu_purchase_type"
          label="First Purchase was any Pricing Option"
          description="Isolates the first time a client purchases this specific type of purchase"
          value="any"
          :checked="purchase_type === 'any'"
          @change="purchase_type = $event"
        />
      </div>
      <div class="form-group">
        <ApolloRadio
          name="fpu_purchase_type"
          label="First Purchase was a specific Pricing Option"
          description="Isolates the first time a client purchases this specific type of purchase"
          value="specific"
          :checked="purchase_type === 'specific'"
          @change="purchase_type = $event"
        />
      </div>

      <div class="options-inner" v-if="purchase_type === 'specific'">
        <div class="form-group">
          <label for="pricing_options">Pricing Option(s)</label>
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
    </form>

    <div class="condition-banner">Time Frame</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="fpu_timeframe"
          label="First Purchase happened around specific dates"
          description="Isolates the first time a client purchases this specific type of purchase during the timeframe"
          value="absolute"
          :checked="timeframe === 'absolute'"
          @change="setFirstPurchaseTimeframe"
        />
      </div>

      <div class="options-inner" v-if="timeframe === 'absolute'">
        <div class="form-group">
          <label>These purchases occured </label>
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
          name="fpu_timeframe"
          label="First Purchase happened relative to the current date"
          description="Isolates the first time a client purchases this specific type of purchase."
          value="relative"
          :checked="timeframe === 'relative'"
          @change="setFirstPurchaseTimeframe"
        />
      </div>

      <div class="options-inner" v-if="timeframe === 'relative'">
        <div class="form-group">
          Every contact who made a purchase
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
          name="fpu_timeframe"
          label="All time"
          description="Isolates the first time a client purchases this specific type of purchase."
          value="all"
          :checked="timeframe === 'all'"
          @change="setFirstPurchaseTimeframe"
        />
      </div>
    </form>

    <div class="condition-banner">Location and Site ID (Optional)</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="fpu_misc"
          label="Select all locations and Site IDs"
          :value="false"
          :checked="misc_filtering === false"
          @change="misc_filtering = $event"
        />
      </div>

      <div class="form-group">
        <ApolloRadio
          name="fpu_misc"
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
          @click.stop="commitCondition"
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
  props: ['locations', 'condition', 'editedRule', 'cancelProps'],
  data() {
    return {
      edit_state: false,
      see_more: false,
      purchase_activated: null,
      purchase_type: null,
      purchased_nothing_before: false,
      purchased_this_before: false,
      timeframe: 'all',
      comparison: null,
      relative_days: 0,
      misc_filtering: false,
      location: null,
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
      pricing_options: [],
      selected_pricing_options: [],
    };
  },
  components: {
    SidebarFooter,
  },
  computed: {
    pricingOptionChoices() {
      return this.pricing_options.map((o) => ({ label: o.name, value: o }));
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
  created() {
    this.fetchPricingOptions();

    if (this.editedRule) {
      this.edit_state = true;
      this.timeframe = this.editedRule.timeframe;
    }
  },
  methods: {
    setFirstPurchaseTimeframe(value) {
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
    fetchServiceCategories() {
      api
        .getServiceCategories()
        .then((response) => {
          this.service_categories = response.service_categories;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchRevenueCategories() {
      api
        .getRevenueCategories()
        .then((response) => {
          this.revenue_categories = response.revenue_categories;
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
        purchase_activated: this.purchase_activated,
        purchase_type: this.purchase_type,
        pricing_options: this.selected_pricing_options,
        timeframe: this.timeframe,
        relative_days: this.relative_days,
        comparison: this.comparison ? this.comparison.value : null,
        start_date: this.dates.start,
        end_date: this.dates.end,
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

.sidebar-inner .condition-banner {
  margin-top: 2rem;
  background-color: #f2f6fa;
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1rem;
  margin-bottom: 1.5rem;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
  padding-left: 1.5rem;
  color: #8b9bac;
  margin-left: -1.5rem;
  margin-right: -1.5rem;
  text-transform: uppercase;
}

.sidebar-inner .condition-banner:first-child {
  margin-top: 0;
}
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

.options-inner {
  margin-left: 2rem;
  border-radius: 6px;
  background-color: #f2f6fa;
  padding-left: 1.5rem;
  padding-right: 1.5rem;
  padding-top: 1rem;
  padding-bottom: 1rem;
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: #1d364b;
}

.options-inner .form-group:first-child {
  margin-top: 0;
}

.options-inner .form-group:last-child {
  margin-bottom: 0;
}

.footer {
  position: fixed;
  display: flex;
  align-items: center;
  bottom: 0;
  width: 100%;
  border-top: 1px solid var(--xpl-color-gray-400);
  padding-top: 0.75rem;
  padding-bottom: 0.75rem;
  padding-left: 1.5rem;
  background-color: white;
  margin-left: -1.5rem;
  margin-right: -1.5rem;
  z-index: 100;
}

.footer button {
  margin: 0;
}
</style>
