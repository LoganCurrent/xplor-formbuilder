<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="bb-row" style="margin-bottom: 1.25rem">
      <div class="bb-col" style="width: 8.33%">
        <span class="step-circle">1</span>
      </div>
      <div style="width: 91.67%" class="v2__heading bb-col">
        Do you want to find all contacts who have or have not ended or exhausted
        a plan?
      </div>
    </div>

    <div class="bb-row" style="margin-bottom: 2rem">
      <div class="bb-col" style="margin-left: 8.33%">
        <ApolloChoicelist
          v-model="ended"
          name="ended"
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
          What plans did the contacts {{ !ended ? 'not ' : '' }}end or exhaust?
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
            </BBForm>
          </div>
        </div>
      </div>
    </div>

    <div class="bb-row" style="margin-bottom: 1.25rem">
      <div class="bb-col" style="width: 8.33%">
        <span class="step-circle">3</span>
      </div>
      <div style="width: 91.67%" class="v2__heading bb-col">
        When did the contacts {{ !ended ? 'not ' : '' }}end or exhaust their
        plan?
      </div>
    </div>

    <div style="margin-bottom: 2rem">
      <div class="bb-row" style="margin-bottom: 1rem">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <ApolloChoicelist
            v-model="timeframe"
            name="timeframe"
            :choices="[
              { label: 'All Time', value: 'all' },
              { label: 'Around static date(s)', value: 'absolute' },
              { label: 'A relative time frame', value: 'relative' },
              ...(goalList
                ? [
                    {
                      label: 'Since entering campaign',
                      value: 'entering_campaign',
                    },
                  ]
                : []),
            ]"
          />
        </div>
      </div>

      <div class="bb-row" v-if="timeframe === 'absolute'">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <div class="options">
            <ApolloChoicelist
              v-model="time_comparison"
              name="time_comparison"
              :choices="[
                { label: 'Before', value: 'before' },
                { label: 'Between', value: 'between' },
                { label: 'After', value: 'after' },
              ]"
            />

            <div
              class="block"
              v-if="time_comparison && time_comparison !== 'between'"
            >
              <ApolloInputDate v-model="dates" placeholder="Pick a date" />
            </div>

            <div
              class="block"
              v-if="time_comparison && time_comparison === 'between'"
            >
              <ApolloInputDate v-model="dates" mode="range" />
            </div>
          </div>
        </div>
      </div>

      <div class="bb-row" v-if="timeframe === 'relative'">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <div class="options">
            <ApolloChoicelist
              v-model="time_comparison"
              name="time_comparison"
              :choices="[
                { label: 'At least', value: 'more' },
                { label: 'Within the last', value: 'within' },
                { label: 'Exactly', value: 'exactly' },
                { label: 'In the next', value: 'future' },
              ]"
            />
            <div class="block" style="display: flex; align-items: center">
              <ApolloNumberInput
                :min="0"
                v-model="relative_days"
                :showControls="true"
              />
              &nbsp; days<span
                v-if="
                  time_comparison &&
                  time_comparison !== 'within' &&
                  time_comparison !== 'future'
                "
                >&nbsp;ago</span
              >.
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="bb-row" style="margin-bottom: 1.25rem">
      <div class="bb-col" style="width: 8.33%">
        <span class="step-circle">4</span>
      </div>
      <div style="width: 91.67%" class="v2__heading bb-col">
        Only capture contacts who have {{ !ended ? 'not ' : '' }}ended or
        exhausted their plan?
      </div>
    </div>

    <div class="bb-row" style="margin-bottom: 2rem">
      <div class="bb-col" style="margin-left: 8.33%">
        <ApolloChoicelist
          v-model="type"
          name="type"
          :choices="[
            { label: 'Contacts who ended', value: 'ended' },
            { label: 'Contacts who exhausted', value: 'exhausted' },
          ]"
        />
      </div>
    </div>

    <SidebarFooter
      :save="saveProps"
      :cancel="cancelProps"
      v-if="$store.getters.featureFlags.newCustomAutomationSegment"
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
      type: 'ended',
      ended: true,
      filter_plan: false,
      selected_plans: [],
      invert_plans: false,
      plans: [],
      selected_types: [],
      invert_types: false,
      types: [],
      selected_revenue_categories: [],
      invert_categories: false,
      categories: [],
      timeframe: 'all',
      time_comparison: null,
      dates: null,
      relative_days: null,
    };
  },
  created() {
    this.fetchPlanProduct();
    this.fetchTypes();
    this.fetchCategories();

    if (this.editedRule) {
      this.ended = this.editedRule.ended;
      this.type = this.editedRule.type;
      this.timeframe = this.editedRule.timeframe;
      this.time_comparison = this.editedRule.time_comparison;
      this.relative_days = this.editedRule.relative_days;

      if (this.editedRule.end_date) {
        this.dates = [this.editedRule.start_date, this.editedRule.end_date];
      } else {
        this.dates = this.editedRule.start_date;
      }

      this.selected_plans = this.editedRule.plans;
      if (this.editedRule.plan_products) {
        this.selected_plans = this.editedRule.plan_products;
      }
      this.selected_types = this.editedRule.types;
      this.selected_revenue_categories = this.editedRule.categories;
      this.invert_plans = this.editedRule.invert_plans;
      this.invert_types = this.editedRule.invert_types;
      this.invert_categories = this.editedRule.invert_categories;

      if (
        this.selected_plans.length ||
        this.selected_types.length ||
        this.selected_revenue_categories.length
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
        ended: this.ended,
        type: this.type,
        timeframe: this.timeframe,
        time_comparison: this.time_comparison,
        start_date: Array.isArray(this.dates) ? this.dates[0] : this.dates,
        end_date: Array.isArray(this.dates) ? this.dates[1] : null,
        relative_days: this.relative_days,
        filter_plan: this.filter_plan,
        plan_products: this.selected_plans,
        types: this.selected_types,
        categories: this.selected_revenue_categories,
        invert_plans: this.invert_plans,
        invert_types: this.invert_types,
        invert_categories: this.invert_categories,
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
