<template>
  <div
    :class="{
      'sidebar-inner': true,
      old: !$store.getters.featureFlags.newCustomAutomationSegment,
    }"
  >
    <div class="condition-banner">Has / Has Not</div>
    <form @submit.prevent>
      <div class="form-group">
        <ApolloRadio
          name="purchased"
          label="Has visited after a purchase"
          description="Get all contacts who have visited after a purchase with the options below"
          :value="true"
          :checked="purchased"
          @change="purchased = $event"
        />
      </div>
      <div class="form-group">
        <ApolloRadio
          name="purchased"
          label="Has not visited after a purchase"
          description="Get all contacts who have not visited after a purchase with the options below"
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
          name="purchase_type"
          :label="purchaseAnyTypeLabel"
          description="Get contacts who visit after any purchase with the following details"
          :value="'any'"
          :checked="purchase_type === 'any'"
          @change="purchase_type = $event"
        />
      </div>
      <div class="form-group">
        <ApolloRadio
          name="purchase_type"
          :label="purchaseSpecificTypeLabel"
          description="Get contacts who visit after a specific purchase with the following details"
          :value="'specific'"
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
          name="timeframe"
          label="Since entering this campaign"
          description="Isolates the first time a client purchases this specific type of purchase."
          :value="'entering_campaign'"
          :checked="timeframe === 'entering_campaign'"
          @change="
            timeframe = $event;
            comparison = null;
          "
        />
      </div>

      <div class="form-group">
        <ApolloRadio
          name="timeframe"
          label="Purchases around specific dates"
          description=" Select before, after, or between static dates. e.g. After July 27th 2018"
          :value="'absolute'"
          :checked="timeframe === 'absolute'"
          @change="
            timeframe = $event;
            comparison = null;
          "
        />
      </div>

      <div class="options-inner" v-if="timeframe === 'absolute'">
        <div class="form-inline">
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
          name="timeframe"
          label="Purchases relative to the current date"
          description="Select at least, less than, or exactly a number of days ago. This is a moving window of time. e.g. Within the last 10 days"
          :value="'relative'"
          :checked="timeframe === 'relative'"
          @change="
            timeframe = $event;
            comparison = null;
          "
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
          name="timeframe"
          label="All time"
          description="See if the contact has met this condition in their entire lifetime"
          :value="'all'"
          :checked="timeframe === 'all'"
          @change="
            timeframe = $event;
            comparison = null;
          "
        />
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
      edit_state: false,
      see_more: false,
      purchased: true,
      purchase_type: 'any',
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
    purchaseAnyTypeLabel() {
      if (this.enrollment) {
        return 'Contact makes any purchase and visits';
      }

      return `Contact has${this.purchased === false ? ' not' : ''} visited after any purchase`;
    },
    purchaseSpecificTypeLabel() {
      if (this.enrollment) {
        return 'Contact makes a specific type of purchase and visits';
      }

      return `Contact has${this.purchased === false ? ' not' : ''} visited after a specific purchase`;
    },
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
    isSaveButtonDisabled() {
      if (
        !this.$store.getters.featureFlags.newCustomAutomationButtonVisibility
      ) {
        return false;
      }

      const isSpecificWithNoOptionSelection =
        this.purchase_type === 'specific' &&
        !this.selected_pricing_options.length;
      const isAbsoluteWithoutRequiredFields =
        this.timeframe === 'absolute' &&
        (!this.comparison || !this.dates?.start);
      const isRelativeWithoutComparison =
        this.timeframe === 'relative' && !this.comparison;
      const isMiscFilteringWithoutLocation =
        this.misc_filtering && !this.location;

      return (
        isSpecificWithNoOptionSelection ||
        isAbsoluteWithoutRequiredFields ||
        isRelativeWithoutComparison ||
        isMiscFilteringWithoutLocation
      );
    },
    saveProps() {
      return {
        label: 'Save Condition',
        isVisible: true,
        disabled: this.isSaveButtonDisabled,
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
      if (this.misc_filtering) {
        this.location = this.locations.filter(
          (l) => l.location_id === this.editedRule.misc.location
        )[0];
      }
    }
  },
  watch: {
    timeframe(_, oldValue) {
      if (
        this.$store.getters.featureFlags.newCustomAutomationSegment &&
        oldValue !== 'all'
      ) {
        this.comparison = null;
      }
    },
  },
  methods: {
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
  width: 100%;
  margin-bottom: 1.25rem;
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

.row {
  margin-right: 0;
  margin-left: 0;
  flex-wrap: nowrap;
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

:deep(.xpl-select) {
  min-width: 13rem;
  margin-left: 0.5rem;

  &:first-child {
    margin-left: 0;
  }
}
</style>
