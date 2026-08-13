<template>
  <div class="sidebar-inner" style="width: 100%">
    <div style="margin-bottom: 2rem">
      <div class="bb-row" style="margin-bottom: 1.25rem">
        <div class="bb-col" style="width: 8.33%">
          <span class="step-circle">1</span>
        </div>
        <div style="width: 91.67%" class="v2__heading bb-col">
          Do you want to find all contacts who have or do not have a plan?
        </div>
      </div>

      <div class="bb-row" style="margin-bottom: 2rem">
        <div class="bb-col" style="margin-left: 8.33%">
          <ApolloChoicelist
            v-model="has_plan"
            name="has_plan"
            :choices="[
              { label: 'Contacts who do', value: true },
              { label: 'Contacts who do not', value: false },
            ]"
          />
        </div>
      </div>

      <div class="bb-row" style="margin-bottom: 1.25rem">
        <div class="bb-col" style="width: 8.33%">
          <span class="step-circle">2</span>
        </div>
        <div style="width: 91.67%" class="v2__heading bb-col">
          What plans do the contacts {{ has_plan ? '' : 'not ' }}have?
        </div>
      </div>

      <div class="bb-row" style="margin-bottom: 1rem">
        <div class="bb-col" style="margin-left: 8.33%">
          <ApolloChoicelist
            v-model="filter_plan"
            name="filter_plan"
            :choices="[
              { label: 'Any Plans', value: false },
              { label: 'Specific Plan(s)', value: true },
            ]"
          />
        </div>
      </div>

      <div class="bb-row" style="margin-bottom: 2rem" v-if="filter_plan">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <div class="options">
            <BBForm>
              <label>Select your Plan(s)</label>
              <BBFormItem>
                <ApolloSelect
                  v-model="selected_plans"
                  mode="multi"
                  filterable
                  placeholder="Plans"
                  style="width: 100%"
                  value-key="id"
                  :choices="planChoices"
                />
                <ApolloToggle
                  v-model="invert_plans"
                  active-text="Filter on everything but the selected Plans"
                />
              </BBFormItem>

              <label>Plan Type(s)</label>
              <BBFormItem>
                <ApolloSelect
                  v-model="selected_types"
                  mode="multi"
                  filterable
                  placeholder="Plan Types"
                  style="width: 100%"
                  :choices="typeChoices"
                />
                <ApolloToggle
                  v-model="invert_types"
                  active-text="Filter on everything but the selected Plan Types"
                />
              </BBFormItem>

              <label>Revenue Categorie(s)</label>
              <BBFormItem>
                <ApolloSelect
                  v-model="selected_revenue_categories"
                  mode="multi"
                  filterable
                  placeholder="Revenue Categories"
                  style="width: 100%"
                  :choices="categoryChoices"
                />
                <ApolloToggle
                  v-model="invert_categories"
                  active-text="Filter on everything but the selected Revenue Categories"
                />
              </BBFormItem>

              <BBFormItem>
                <ApolloCheckbox v-model="membership_only"
                  >Only include Plans that grant Memberships</ApolloCheckbox
                >
              </BBFormItem>

              <BBFormItem>
                <ApolloCheckbox v-model="no_end_date"
                  >Only include Plans with no End Date</ApolloCheckbox
                >
              </BBFormItem>

              <BBFormItem>
                <ApolloCheckbox v-model="start_date_future"
                  >Only include Plans with Start Date strictly in the
                  future</ApolloCheckbox
                >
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
          How many visits are remaining on those plans?
        </div>
      </div>

      <div class="bb-row" style="margin-bottom: 1rem">
        <div class="bb-col" style="margin-left: 8.33%">
          <ApolloChoicelist
            v-model="filter_visits"
            name="filter_visits"
            :choices="[
              { label: 'Any amount', value: false },
              { label: 'Specific amount', value: true },
            ]"
          />
        </div>
      </div>

      <div class="bb-row" style="margin-bottom: 2rem" v-if="filter_visits">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <div class="options">
            <ApolloChoicelist
              v-model="visit_comparison"
              name="visit_comparison"
              :choices="[
                { label: 'At least', value: 'more' },
                { label: 'Less than', value: 'less' },
                { label: 'Exactly', value: 'exactly' },
                { label: 'Between', value: 'between' },
              ]"
            />
            <div style="margin-top: 1rem" v-if="visit_comparison">
              <div v-if="visit_comparison && visit_comparison !== 'between'">
                <ApolloNumberInput
                  v-model="visit_number_start"
                  :min="0"
                  :showControls="true"
                />
              </div>
              <div v-if="visit_comparison && visit_comparison === 'between'">
                <ApolloNumberInput
                  v-model="visit_number_start"
                  :min="0"
                  :showControls="true"
                />
                and
                <ApolloNumberInput
                  v-model="visit_number_end"
                  :min="0"
                  :showControls="true"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <SidebarFooter
      :save="saveProps"
      :cancel="cancelProps"
      v-if="
        $store.getters.featureFlags.newCustomAutomationSegment && !!cancelProps
      "
    />
    <BBForm v-else>
      <BBFormItem>
        <ApolloButton variant="primary" @click.stop="commitCondition"
          >Save this condition</ApolloButton
        >
      </BBFormItem>
    </BBForm>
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
    planChoices() {
      return this.plans.map((plan) => ({ label: plan.name, value: plan }));
    },
    typeChoices() {
      return this.types.map((type) => ({ label: type.name, value: type.name }));
    },
    categoryChoices() {
      return this.categories.map((cat) => ({
        label: cat.name,
        value: cat.name,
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
      filter_plan: false,
      filter_visits: false,
      selected_plans: [],
      invert_plans: false,
      plans: [],
      selected_types: [],
      invert_types: false,
      types: [],
      selected_revenue_categories: [],
      invert_categories: false,
      categories: [],
      visit_comparison: null,
      visit_number_start: null,
      visit_number_end: null,
      membership_only: false,
      no_end_date: null,
      start_date_future: null,
      has_plan: true,
    };
  },
  created() {
    this.fetchPlanProduct();
    this.fetchTypes();
    this.fetchCategories();

    if (this.editedRule) {
      this.selected_plans = this.editedRule.plans;
      if (this.editedRule.plan_products) {
        this.selected_plans = this.editedRule.plan_products;
      }
      this.selected_types = this.editedRule.types;
      this.selected_revenue_categories = this.editedRule.categories;
      this.invert_plans = this.editedRule.invert_plans;
      this.invert_types = this.editedRule.invert_types;
      this.invert_categories = this.editedRule.invert_categories;

      this.has_plan = this.editedRule.has_plan;
      this.filter_visits = this.editedRule.filter_visits;
      this.visit_comparison = this.editedRule.visit_comparison;
      this.visit_number_start = this.editedRule.visit_number_start;
      this.visit_number_end = this.editedRule.visit_number_end;
      this.membership_only = this.editedRule.membership_only;
      this.no_end_date = this.editedRule.no_end_date;
      this.start_date_future = this.editedRule.start_date_future;

      if (
        this.selected_plans.length ||
        this.selected_types.length ||
        this.selected_revenue_categories.length ||
        this.has_plan
      ) {
        this.filter_plan = true;
      }
    }
  },
  methods: {
    fetchPlanProduct() {
      api
        .getPikePlanProducts()
        .then((response) => {
          this.plans = response.plans;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchPlans() {
      api
        .getPersonPlans()
        .then((response) => {
          this.plans = response.plans;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchTypes() {
      api
        .getPlanTypes()
        .then((response) => {
          this.types = response.types;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    fetchCategories() {
      api
        .getPlanCategories()
        .then((response) => {
          this.categories = response.categories;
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
        has_plan: this.has_plan,
        membership_only: this.membership_only,
        filter_visits: this.filter_visits,
        visit_comparison: this.visit_comparison,
        visit_number_start: this.visit_number_start,
        visit_number_end: this.visit_number_end,
        filter_plan: this.filter_plan,
        plan_products: this.selected_plans,
        invert_plans: this.invert_plans,
        types: this.selected_types,
        invert_types: this.invert_types,
        categories: this.selected_revenue_categories,
        invert_categories: this.invert_categories,
        no_end_date: this.no_end_date,
        start_date_future: this.start_date_future,
      };

      EventBus.$emit('conditions_selection.commit', payload);
    },
  },
};
</script>
<style lang="scss" scoped>
.options {
  padding: 1.25rem;
  background-color: #f5f8fb;
}
</style>
