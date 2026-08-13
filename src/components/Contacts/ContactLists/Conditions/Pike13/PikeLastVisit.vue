<template>
  <div class="sidebar-inner" style="width: 100%">
    <div class="bb-row" style="margin-bottom: 1.25rem">
      <div class="bb-col" style="width: 8.33%">
        <span class="step-circle">1</span>
      </div>
      <div style="width: 91.67%" class="v2__heading bb-col">
        What type of Last Interaction would you like to filter on?
      </div>
    </div>

    <div style="margin-bottom: 2rem">
      <div class="bb-row" style="margin-bottom: 1rem">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <ApolloChoicelist
            v-model="last_visit_type"
            name="last_visit_type"
            :choices="[
              { label: 'Last Visit', value: 'visit' },
              { label: 'Last Visit and Purchase', value: 'both' },
            ]"
          />
        </div>
      </div>

      <div class="bb-row">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <div class="options">
            <ApolloChoicelist
              v-model="time_comparison"
              name="time_comparison"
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
              &nbsp; days<span
                v-if="time_comparison && time_comparison !== 'within'"
                >&nbsp;ago</span
              >.
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="bb-row" style="margin-bottom: 1.25rem">
      <div class="bb-col" style="width: 8.33%">
        <span class="step-circle">2</span>
      </div>
      <div style="width: 91.67%" class="v2__heading bb-col">
        Should the Last Interaction be of a specific Plan?
      </div>
    </div>

    <div style="margin-bottom: 2rem">
      <div class="bb-row" style="margin-bottom: 1rem">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <ApolloChoicelist
            v-model="filter_plan"
            name="filter_plan"
            :choices="[
              { label: 'Any Plan', value: false },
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
                  :choices="planChoices"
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
        Should the Last Interaction be of a specific Service?
      </div>
    </div>

    <div style="margin-bottom: 2rem">
      <div class="bb-row" style="margin-bottom: 1rem">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <ApolloChoicelist
            v-model="filter_service"
            name="filter_service"
            :choices="[
              { label: 'Any Service', value: false },
              { label: 'Specific Service(s)', value: true },
            ]"
          />
        </div>
      </div>

      <div class="bb-row" style="margin-bottom: 2rem" v-if="filter_service">
        <div class="bb-col" style="width: 91.67%; margin-left: 8.33%">
          <div class="options">
            <BBForm>
              <label>Select your Service(s)</label>
              <BBFormItem>
                <ApolloSelect
                  v-model="selected_services"
                  mode="multi"
                  filterable
                  placeholder="Services"
                  style="width: 100%"
                  :choices="serviceChoices"
                />
              </BBFormItem>
            </BBForm>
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
    saveProps() {
      return {
        label: 'Save Condition',
        isVisible: true,
        onClick: this.commitCondition,
      };
    },
    planChoices() {
      return this.plans.map((plan) => ({
        label: plan.name,
        value: plan.name,
      }));
    },
    typeChoices() {
      return this.types.map((type) => ({
        label: type.name,
        value: type.name,
      }));
    },
    categoryChoices() {
      return this.categories.map((category) => ({
        label: category.name,
        value: category.name,
      }));
    },
    serviceChoices() {
      return this.services.map((service) => ({
        label: service.name,
        value: service.name,
      }));
    },
  },
  data() {
    return {
      last_visit_type: 'visit',
      time_comparison: null,
      relative_days: null,
      filter_plan: false,
      selected_plans: [],
      plans: [],
      selected_types: [],
      types: [],
      selected_revenue_categories: [],
      categories: [],
      filter_service: false,
      services: [],
      selected_services: [],
    };
  },
  created() {
    this.fetchPlans();
    this.fetchTypes();
    this.fetchCategories();
    this.fetchServiceNames();

    if (this.editedRule) {
      this.last_visit_type = this.editedRule.last_visit_type;
      this.time_comparison = this.editedRule.time_comparison;
      this.relative_days = this.editedRule.relative_days;

      this.selected_plans = this.editedRule.plans;
      this.selected_types = this.editedRule.types;
      this.selected_revenue_categories = this.editedRule.categories;
      this.selected_services = this.editedRule.services;

      if (
        this.selected_plans.length ||
        this.selected_types.length ||
        this.selected_revenue_categories.length
      ) {
        this.filter_plan = true;
      }

      if (this.selected_services && this.selected_services.length) {
        this.filter_service = true;
      }
    }
  },
  methods: {
    fetchServiceNames() {
      api
        .getServiceNames()
        .then((response) => {
          this.services = response.service_names;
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
        last_visit_type: this.last_visit_type,
        time_comparison: this.time_comparison,
        relative_days: this.relative_days,
        filter_plan: this.filter_plan,
        plans: this.selected_plans,
        types: this.selected_types,
        categories: this.selected_revenue_categories,
        services: this.selected_services,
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
