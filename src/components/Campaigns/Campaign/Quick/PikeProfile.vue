<template>
  <div class="condition">
    <BBForm>
      <BBFormItem>Any contact when they create a Pike13 profile.</BBFormItem>
      <BBFormItem>
        <ApolloButton variant="primary" @click.stop="commitCondition"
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
  methods: {
    commitCondition() {
      const payload = {
        condition: {
          uuid: this.uuid,
          quick: true,
        },
        timeframe: 'relative',
        time_comparison: 'within',
        start_date: null,
        end_date: null,
        relative_days: 2,
        source_types: [],
        type_filtering: false,
      };
      EventBus.$emit('condition.commit', payload);
    },
  },
};
</script>
