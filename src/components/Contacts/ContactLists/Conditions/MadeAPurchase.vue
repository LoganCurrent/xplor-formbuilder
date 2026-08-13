<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="condition-banner">Has / Has Not</div>
    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="map_purchased"
          label="Has Purchased"
          description="Get all contacts who made a purchase with the options below"
          :value="true"
          :checked="purchased === true"
          @change="purchased = $event"
        />
      </div>
      <div class="form-group">
        <ApolloRadio
          name="map_purchased"
          label="Has Not Purchased"
          description="Get all contacts who have not made a purchase with the options below"
          :value="false"
          :checked="purchased === false"
          @change="purchased = $event"
        />
      </div>
    </form>

    <div class="condition-banner">Purchase Details</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="map_purchase_type"
          :label="
            !enrollment
              ? `Contact has${purchased === false ? ' not' : ''} made any purchase in the time frame`
              : 'Contact makes any purchase'
          "
          description="Get contacts who make any purchase"
          value="any"
          :checked="purchase_type === 'any'"
          @change="purchase_type = $event"
        />
      </div>
      <div class="form-group">
        <ApolloRadio
          name="map_purchase_type"
          :label="
            !enrollment
              ? `Contact has${purchased === false ? ' not' : ''} made a specific purchase in the time frame`
              : 'Contact makes a specific purchase'
          "
          description="Get contacts who make a specific purchase with the following details"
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

        <div v-if="see_more">
          <div class="form-group">
            <label for="service_categories">Service Categories</label>
            <div class="multiselect-block">
              <ApolloFilterableSelect
                v-model="selected_service_categories"
                :choices="serviceCategoryChoices"
                placeholder="Select Service Categories"
                value-key="id"
                mode="multi"
              />
            </div>
          </div>
          <div class="form-group">
            <label for="revenue_categories">Revenue Categories</label>
            <div class="multiselect-block">
              <ApolloFilterableSelect
                v-model="selected_revenue_categories"
                :choices="revenueCategoryChoices"
                placeholder="Select Revenue Categories"
                value-key="id"
                mode="multi"
              />
            </div>
          </div>
        </div>

        <div
          class="text-muted small see-more"
          v-if="purchase_type === 'specific' && !see_more"
          @click="see_more = !see_more"
        >
          Show more options (Service Categories... etc)
          <ApolloIcon icon="chevron-down" :size="16" />
        </div>
        <div
          class="text-muted small see-more"
          v-if="purchase_type === 'specific' && see_more"
          @click="see_more = !see_more"
        >
          Hide more options
          <ApolloIcon icon="chevron-up" :size="16" />
        </div>
      </div>
    </form>

    <div class="condition-banner">Time Frame</div>

    <form @submit.prevent>
      <div class="form-group" v-if="goalList">
        <ApolloRadio
          name="map_timeframe"
          label="Since entering this campaign"
          description="See if the contact has met this condition since entering this auto-campaign"
          value="entering_campaign"
          :checked="timeframe === 'entering_campaign'"
          @change="setMadeAPurchaseTimeframe"
        />
      </div>

      <div class="form-group">
        <ApolloRadio
          name="map_timeframe"
          label="Purchases around specific dates"
          description="Select before, after, or between static dates. e.g. After July 27th 2018"
          value="absolute"
          :checked="timeframe === 'absolute'"
          @change="setMadeAPurchaseTimeframe"
        />
      </div>

      <div class="options-inner" v-if="timeframe === 'absolute'">
        <div class="form-inline">
          <label>These purchases occured</label>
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
          name="map_timeframe"
          label="Purchases relative to the current date"
          description="Select at least, less than, or exactly a number of days ago. This is a moving window of time. e.g. Within the last 10 days"
          value="relative"
          :checked="timeframe === 'relative'"
          @change="setMadeAPurchaseTimeframe"
        />
      </div>

      <div class="options-inner" v-if="timeframe === 'relative'">
        <div class="form-inline">
          Every contact who made a purchase
          <ApolloSelect
            v-model="comparison"
            :choices="comparisonNumberChoices"
            placeholder="Select a comparison"
            value-key="value"
            style="min-width: 13rem; width: 13rem; max-width: 13rem"
          />
          &nbsp;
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
          name="map_timeframe"
          label="All time"
          description="See if the contact has met this condition in their entire lifetime"
          value="all"
          :checked="timeframe === 'all'"
          @change="setMadeAPurchaseTimeframe"
        />
      </div>
    </form>

    <div class="condition-banner">Location and Site ID (Optional)</div>

    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="map_misc"
          label="Select all locations and Site IDs"
          :value="false"
          :checked="misc_filtering === false"
          @change="misc_filtering = $event"
        />
      </div>

      <div class="form-group">
        <ApolloRadio
          name="map_misc"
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

    <form
      @submit.prevent
      v-if="!$store.getters.featureFlags.newCustomAutomationSegment"
    >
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
  props: [
    'locations',
    'condition',
    'editedRule',
    'enrollment',
    'goalList',
    'cancelProps',
  ],
  data() {
    return {
      see_more: false,
      purchased: true,
      purchase_type: 'any',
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
      service_categories: [],
      selected_service_categories: [],
      revenue_categories: [],
      selected_revenue_categories: [],
    };
  },
  components: {
    SidebarFooter,
  },
  computed: {
    pricingOptionChoices() {
      return this.pricing_options.map((o) => ({ label: o.name, value: o }));
    },
    serviceCategoryChoices() {
      return this.service_categories.map((c) => ({ label: c.name, value: c }));
    },
    revenueCategoryChoices() {
      return this.revenue_categories.map((c) => ({ label: c.name, value: c }));
    },
    comparisonDateChoices() {
      return this.comparisons_date.map((c) => ({ label: c.label, value: c }));
    },
    comparisonNumberChoices() {
      return this.comparisons_number.map((c) => ({ label: c.label, value: c }));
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
    this.fetchServiceCategories();
    this.fetchRevenueCategories();

    if (this.editedRule) {
      this.purchased = this.editedRule.purchase;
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

      this.purchase_type = this.editedRule.purchase_type;
      this.selected_pricing_options = this.editedRule.pricing_options;
      this.selected_service_categories = this.editedRule.service_categories;
      this.selected_revenue_categories = this.editedRule.revenue_categories;

      this.misc_filtering = this.editedRule.misc.filtering;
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
    setMadeAPurchaseTimeframe(value) {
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
        purchase: this.purchased,
        purchase_type: this.purchase_type,
        pricing_options: this.selected_pricing_options,
        service_categories: this.selected_service_categories,
        revenue_categories: this.selected_revenue_categories,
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
  position: relative;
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
</style>
