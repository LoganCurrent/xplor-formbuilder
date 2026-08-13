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
          What service did the contacts {{ !purchased ? 'not ' : '' }}purchase?
        </div>
      </div>

      <div class="bb-row" style="margin-bottom: 1rem">
        <div class="bb-col" style="margin-left: 8.33%">
          <ApolloChoicelist
            v-model="purchase_type"
            name="purchase_type"
            :choices="[
              { label: 'Any service', value: 'any' },
              { label: 'A specific service', value: 'specific' },
            ]"
          />
        </div>
      </div>

      <div
        class="bb-row"
        style="margin-bottom: 2rem"
        v-if="purchase_type === 'specific'"
      >
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <div class="options">
            <BBForm :label-position="'top'" label-width="100px">
              <label>Pricing Option(s)</label>
              <BBFormItem>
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
              </BBFormItem>

              <div v-if="see_more" style="margin-top: 1.5rem">
                <label>Contract(s)</label>
                <BBFormItem>
                  <ApolloSelect
                    v-model="selected_contracts"
                    collapse-tags
                    mode="multi"
                    filterable
                    placeholder="Select Contract(s)"
                    style="display: block"
                    value-key="id"
                    :choices="contractChoices"
                  />
                </BBFormItem>

                <label>Service Categorie(s)</label>
                <BBFormItem>
                  <ApolloSelect
                    v-model="selected_service_categories"
                    collapse-tags
                    mode="multi"
                    filterable
                    placeholder="Select Service Categorie(s)"
                    style="display: block"
                    value-key="id"
                    :choices="serviceCategoryChoices"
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

                <div style="margin-top: 1.5rem; margin-bottom: 1rem">
                  <ApolloToggle v-model="auto_pay" />
                  <label>Only Include Auto-Pay</label>
                </div>
              </div>

              <a
                href="#"
                @click.stop="see_more = !see_more"
                v-if="!see_more"
                class="v2__caption subdued"
                >Show more options (contracts, service and revenue categories,
                auto-pay)</a
              >
              <a
                href="#"
                @click.stop="see_more = !see_more"
                v-if="see_more"
                class="v2__caption subdued"
                >Show less options (contracts, service and revenue categories,
                auto-pay)</a
              >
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

      <div style="margin-bottom: 2rem">
        <div class="bb-row" style="margin-bottom: 1rem">
          <div class="bb-col" style="margin-left: 8.33%">
            <ApolloChoicelist
              v-model="timeframe"
              name="timeframe"
              :choices="[
                { label: 'All Time', value: 'all' },
                { label: 'Around static date(s)', value: 'absolute' },
                { label: 'A relative time frame', value: 'relative' },
                {
                  label: 'Since entering campaign',
                  value: 'entering_campaign',
                },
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
                  :min="0"
                  v-model="relative_days"
                  :showControls="true"
                />
                &nbsp; days<span v-if="comparison && comparison !== 'within'"
                  >&nbsp;ago</span
                >.
              </div>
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

      <div class="bb-row" style="margin-bottom: 1rem">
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

      <div class="bb-row" v-if="misc_filtering">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <div class="options">
            <label>Location(s)</label>
            <ApolloSelect
              v-model="location"
              mode="multi"
              filterable
              placeholder="Select Location(s)"
              style="display: block"
              value-key="location_id"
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
      comparison: 'before',
      relative_days: 1,
      misc_filtering: false,
      location: null,
      pricing_options: [],
      selected_pricing_options: [],
      service_categories: [],
      selected_service_categories: [],
      revenue_categories: [],
      selected_revenue_categories: [],
      contracts: [],
      selected_contracts: [],
    };
  },
  computed: {
    pricingOptionChoices() {
      return this.pricing_options.map((opt) => ({
        label: opt.name,
        value: opt,
      }));
    },
    contractChoices() {
      return this.contracts.map((c) => ({
        label: c.name,
        value: c,
      }));
    },
    serviceCategoryChoices() {
      return this.service_categories.map((cat) => ({
        label: cat.name,
        value: cat,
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
        value: loc,
      }));
    },
    isSaveButtonDisabled() {
      if (
        !this.$store.getters.featureFlags.newCustomAutomationButtonVisibility
      ) {
        return false;
      }
      const hasInvalidPurchaseTypeWithoutSelection =
        this.purchase_type !== 'any' && !this.selected_pricing_options.length;
      const hasAbsoluteTimeframeWithoutRequiredData =
        this.timeframe === 'absolute' && (!this.comparison || !this.dates);
      const hasRelativeTimeframeWithoutComparison =
        this.timeframe === 'relative' && !this.comparison;
      const hasMiscFilterWithoutLocation =
        this.misc_filtering && !this.location;

      return (
        hasInvalidPurchaseTypeWithoutSelection ||
        hasAbsoluteTimeframeWithoutRequiredData ||
        hasRelativeTimeframeWithoutComparison ||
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
  created() {
    this.fetchPricingOptions();
    this.fetchServiceCategories();
    this.fetchRevenueCategories();
    this.fetchContracts();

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
      this.selected_pricing_options = this.editedRule.pricing_options;
      this.selected_service_categories = this.editedRule.service_categories;
      this.selected_revenue_categories = this.editedRule.revenue_categories;
      this.selected_contracts = this.editedRule.contracts;
      this.auto_pay = this.editedRule.auto_pay;

      if (
        this.selected_service_categories.length ||
        this.selected_revenue_categories.length ||
        this.auto_pay
      ) {
        this.see_more = true;
      }

      this.misc_filtering = this.editedRule.misc.filtering;
      if (this.misc_filtering) {
        this.location = this.editedRule.misc.location;
      }
    }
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
    fetchContracts() {
      api
        .getContracts()
        .then((response) => {
          this.contracts = response.contracts;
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
        auto_pay: this.auto_pay,
        purchase: this.purchased,
        purchase_type: this.purchase_type,
        pricing_options: this.selected_pricing_options,
        service_categories: this.selected_service_categories,
        revenue_categories: this.selected_revenue_categories,
        contracts: this.selected_contracts,
        timeframe: this.timeframe,
        relative_days: this.relative_days,
        comparison: this.comparison,
        start_date: Array.isArray(this.dates) ? this.dates[0] : this.dates,
        end_date: Array.isArray(this.dates) ? this.dates[1] : null,
        misc: {
          filtering: this.misc_filtering,
          location: this.location,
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
