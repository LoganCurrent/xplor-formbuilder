<template>
  <div
    :class="{
      'sidebar-inner': true,
      old: !$store.getters.featureFlags.newCustomAutomationSegment,
    }"
  >
    <div class="bb-row" style="margin-bottom: 1.25rem">
      <div class="bb-col" style="width: 8.33%">
        <span class="step-circle">1</span>
      </div>
      <div style="width: 91.67%" class="v2__heading bb-col">
        Do you want to find all contacts who have or have not made a purchase
      </div>
    </div>

    <div class="bb-row" style="margin-bottom: 2rem">
      <div class="bb-col" style="margin-left: 8.33%">
        <ApolloChoicelist
          v-model="purchased"
          name="purchased"
          :choices="[
            { label: 'Contacts who have', value: true },
            { label: 'Contacts who have not', value: false },
          ]"
        />
      </div>
    </div>

    <div style="margin-bottom: 2rem">
      <div class="bb-row" style="margin-bottom: 1.25rem">
        <div class="bb-col" style="width: 8.33%">
          <span class="step-circle">2</span>
        </div>
        <div style="width: 91.67%" class="v2__heading bb-col">
          What products did the contacts {{ !purchased ? 'not ' : '' }}purchase?
        </div>
      </div>

      <div class="bb-row" style="margin-bottom: 1.5rem">
        <div class="bb-col" style="margin-left: 8.33%">
          <ApolloChoicelist
            v-model="purchase_type"
            name="purchase_type"
            :choices="[
              { label: 'Any products', value: 'any' },
              { label: 'Specific product(s)', value: 'specific' },
            ]"
          />
        </div>
      </div>

      <div class="bb-row" v-if="purchase_type === 'specific'">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <div class="options">
            <BBForm :label-position="'top'" label-width="100px">
              <label>Product(s)</label>
              <BBFormItem>
                <ApolloSelect
                  v-model="selected_products"
                  collapse-tags
                  mode="multi"
                  filterable
                  placeholder="Select Product(s)"
                  style="display: block"
                  value-key="id"
                  :choices="productChoices"
                />
              </BBFormItem>
              <label>Revenue Categorie(s)</label>
              <BBFormItem>
                <ApolloSelect
                  v-model="selected_revenue_categories"
                  collapse-tags
                  mode="multi"
                  filterable
                  placeholder="Select Revenue Categorie(s)"
                  style="display: block"
                  value-key="id"
                  :choices="revenueCategoryChoices"
                />
              </BBFormItem>
            </BBForm>
          </div>
        </div>
      </div>
    </div>

    <div style="margin-bottom: 2rem">
      <div class="bb-row" style="margin-bottom: 1.25rem">
        <div class="bb-col" style="width: 8.33%">
          <span class="step-circle">3</span>
        </div>
        <div style="width: 91.67%" class="v2__heading bb-col">
          When did the contacts {{ !purchased ? 'not ' : '' }}make their
          purchase?
        </div>
      </div>

      <div class="bb-row" style="margin-bottom: 1.5rem">
        <div class="bb-col" style="margin-left: 8.33%">
          <ApolloChoicelist
            v-model="timeframe"
            name="timeframe"
            :choices="[
              { label: 'All Time', value: 'all' },
              { label: 'Around static date(s)', value: 'absolute' },
              { label: 'A relative time frame', value: 'relative' },
              { label: 'Since entering campaign', value: 'entering_campaign' },
            ]"
          />
        </div>
      </div>

      <div class="bb-row" v-if="timeframe === 'absolute'">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <div class="options">
            <ApolloChoicelist
              v-model="comparison"
              name="comparison"
              :choices="[
                { label: 'Before', value: 'before' },
                { label: 'Between', value: 'between' },
                { label: 'After', value: 'after' },
              ]"
            />

            <div class="block" v-if="comparison && comparison !== 'between'">
              <ApolloInputDate v-model="dates" placeholder="Pick a date" />
            </div>

            <div class="block" v-if="comparison && comparison === 'between'">
              <ApolloInputDate v-model="dates" mode="range" />
            </div>
          </div>
        </div>
      </div>

      <div class="bb-row" v-if="timeframe === 'relative'">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <div class="options">
            <ApolloChoicelist
              v-model="comparison"
              name="comparison"
              :choices="[
                { label: 'At least', value: 'more' },
                { label: 'Within the last', value: 'within' },
                { label: 'Exactly', value: 'exactly' },
              ]"
            />
            <div class="block" style="display: flex; align-items: center">
              <ApolloNumberInput
                min="0"
                v-model="relative_days"
                :showControls="true"
              />
              &nbsp;days<span v-if="comparison && comparison !== 'within'"
                >&nbsp;ago</span
              >.
            </div>
          </div>
        </div>
      </div>
    </div>

    <div style="margin-bottom: 2rem">
      <div class="bb-row" style="margin-bottom: 1.25rem">
        <div class="bb-col" style="width: 8.33%">
          <span class="step-circle">4</span>
        </div>
        <div style="width: 91.67%" class="v2__heading bb-col">
          Where did the contacts {{ !purchased ? 'not ' : '' }}make their
          purchase?
        </div>
      </div>

      <div class="bb-row" style="margin-bottom: 1.5rem">
        <div class="bb-col" style="margin-left: 8.33%">
          <ApolloChoicelist
            v-model="misc_filtering"
            name="misc_filtering"
            :choices="[
              { label: 'Any location', value: false },
              { label: 'Specific Location(s)', value: true },
            ]"
          />
        </div>
      </div>

      <div class="bb-row" style="margin-bottom: 3rem" v-if="misc_filtering">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <div class="options">
            <label>Location(s)</label>
            <ApolloSelect
              v-model="location"
              mode="multi"
              filterable
              placeholder="Select Location(s)"
              style="display: block"
              :choices="locationChoices"
            />
          </div>
        </div>
      </div>
    </div>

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
  components: { SidebarFooter },
  data() {
    return {
      dates: null,
      auto_pay: false,
      see_more: false,
      purchased: true,
      purchase_type: 'any',
      timeframe: 'all',
      comparison: null,
      relative_days: 1,
      misc_filtering: false,
      location: null,
      products: [],
      selected_products: [],
      revenue_categories: [],
      selected_revenue_categories: [],
    };
  },
  computed: {
    productChoices() {
      return this.products.map((prod) => ({
        label: prod.name,
        value: prod,
      }));
    },
    revenueCategoryChoices() {
      return this.revenue_categories.map((cat) => ({
        label: cat.name,
        value: cat,
      }));
    },
    locationChoices() {
      return this.locations.map((loc) => ({
        label: loc.location_name,
        value: loc.location_id,
      }));
    },
    isSaveButtonDisabled() {
      if (
        !this.$store.getters.featureFlags.newCustomAutomationButtonVisibility
      ) {
        return false;
      }
      const hasAbsoluteTimeframeWithoutRequiredData =
        this.timeframe === 'absolute' && (!this.comparison || !this.dates);
      const hasRelativeTimeframeWithoutComparison =
        this.timeframe === 'relative' && !this.comparison;
      const hasInvalidPurchaseTypeWithoutSelection =
        this.purchase_type !== 'any' &&
        (!this.selected_products.length ||
          !this.selected_revenue_categories.length);
      const hasMiscFilterWithoutLocation =
        this.misc_filtering && !this.location;

      return (
        hasAbsoluteTimeframeWithoutRequiredData ||
        hasRelativeTimeframeWithoutComparison ||
        hasInvalidPurchaseTypeWithoutSelection ||
        hasMiscFilterWithoutLocation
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
    this.fetchProducts();
    this.fetchRevenueCategories();

    if (this.editedRule) {
      this.purchased = this.editedRule.purchase;
      this.timeframe = this.editedRule.timeframe;

      this.comparison = this.editedRule.comparison;

      this.relative_days = this.editedRule.relative_days;
      if (this.editedRule.end_date) {
        this.dates = [this.editedRule.start_date, this.editedRule.end_date];
      } else {
        this.dates = this.editedRule.start_date;
      }
      this.purchase_type = this.editedRule.purchase_type;
      this.selected_products = this.editedRule.products;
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
    fetchProducts() {
      api
        .getProducts()
        .then((response) => {
          this.products = response.products;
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
        products: this.selected_products,
        revenue_categories: this.selected_revenue_categories,
        timeframe: this.timeframe,
        relative_days: this.relative_days,
        comparison: this.comparison,
        start_date: Array.isArray(this.dates) ? this.dates[0] : this.dates,
        end_date: Array.isArray(this.dates) ? this.dates[1] : null,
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

.options {
  padding: 1.25rem;
  background-color: #f5f8fb;
}

.sidebar-inner .condition-banner:first-child {
  margin-top: 0;
}
</style>
