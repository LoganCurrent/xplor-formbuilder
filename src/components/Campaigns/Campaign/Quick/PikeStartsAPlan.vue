<template>
  <div class="condition">
    <BBForm>
      <label
        >Any contact who starts any of the following plans for the first time
        ever</label
      >
      <BBFormItem>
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
        <ApolloButton
          variant="primary"
          @click.stop="commitCondition"
          :disabled="!selected_plans.length"
          >Save</ApolloButton
        >
      </BBFormItem>
    </BBForm>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';

export default {
  props: ['uuid', 'rule', 'campaignItem'],
  computed: {
    planChoices() {
      return this.plans.map((plan) => ({
        label: plan.name,
        value: plan.name,
      }));
    },
  },
  data() {
    return {
      plans: [],
      selected_plans: [],
    };
  },
  created() {
    this.fetchPlans();

    if (this.rule && this.rule.length && this.rule[0].plans) {
      this.selected_plans = this.rule[0].plans;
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
        started: true,
        timeframe: 'relative',
        time_comparison: 'within',
        start_date: null,
        end_date: null,
        relative_days: 2,
        filter_plan: true,
        plans: this.selected_plans,
        types: [],
        categories: [],
      };
      EventBus.$emit('condition.commit', payload);
    },
  },
};
</script>
