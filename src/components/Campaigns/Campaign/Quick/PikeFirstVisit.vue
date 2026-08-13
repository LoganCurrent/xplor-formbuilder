<template>
  <div class="condition">
    <BBForm>
      <BBFormItem>
        Any contact after their first visit at your business with
        <ApolloSelect v-model="filter_plan" :choices="filterPlanChoices" />
      </BBFormItem>
      <BBFormItem v-if="filter_plan">
        <ApolloSelect
          v-model="selected_plans"
          mode="multi"
          filterable
          placeholder="Plan(s)"
          style="width: 100%"
          :choices="planChoices"
        />
      </BBFormItem>

      <BBFormItem>
        <ApolloButton variant="primary" @click.stop="commitCondition"
          >Save</ApolloButton
        >
      </BBFormItem>
    </BBForm>
  </div>
</template>
<script>
import * as api from '@/api';
import EventBus from '@/event-bus';

export default {
  props: ['uuid', 'rule', 'campaignItem'],
  computed: {
    filterPlanChoices() {
      return [
        { label: 'Any plan', value: false },
        { label: 'Specific plans', value: true },
      ];
    },
    planChoices() {
      return this.plans.map((plan) => ({
        label: plan.name,
        value: plan.name,
      }));
    },
  },
  data() {
    return {
      filter_plan: false,
      plans: [],
      selected_plans: [],
    };
  },
  created() {
    this.fetchPlans();

    if (this.rule && this.rule.length && this.rule[0].plans) {
      this.selected_plans = this.rule[0].plans;

      if (this.selected_plans.length) {
        this.filter_plan = true;
      }
    }
  },
  methods: {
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
    commitCondition() {
      const payload = {
        condition: {
          uuid: this.uuid,
          quick: true,
        },
        time_comparison: 'all',
        relative_days: null,
        filter_plan: this.filter_plan,
        plans: this.selected_plans,
        types: [],
        categories: [],
      };
      EventBus.$emit('condition.commit', payload);
    },
  },
};
</script>
