<template>
  <div class="condition">
    <BBForm>
      <BBFormItem>
        Any contact whose last interaction was exactly
        <ApolloNumberInput
          :min="0"
          v-model="relative_days"
          :showControls="true"
        />
        days ago.
      </BBFormItem>

      <BBFormItem>
        <ApolloButton
          variant="primary"
          @click.stop="commitCondition"
          :disabled="!relative_days"
          >Save</ApolloButton
        >
      </BBFormItem>
    </BBForm>
  </div>
</template>
<script>
import EventBus from '@/event-bus';

export default {
  props: ['uuid', 'rule', 'campaignItem'],
  data() {
    return {
      relative_days: null,
    };
  },
  created() {
    if (this.rule && this.rule.length && this.rule[0].relative_days) {
      this.relative_days = this.rule[0].relative_days;
    }
  },
  methods: {
    commitCondition() {
      const payload = {
        condition: {
          uuid: this.uuid,
          quick: true,
        },
        last_visit_type: 'visit',
        time_comparison: 'exactly',
        relative_days: this.relative_days,
        filter_plan: false,
        plans: [],
        types: [],
        categories: [],
      };
      EventBus.$emit('condition.commit', payload);
    },
  },
};
</script>
