<template>
  <div class="condition">
    <form @submit.prevent>
      <label
        >Any contact who purchases any of the selected pricing options for the
        first time ever:</label
      >
      <div class="multiselect-block">
        <ApolloFilterableSelect
          v-model="selected_pricing_options"
          placeholder="Select Pricing Option(s)"
          :choices="pricingChoices"
          value-key="id"
          :searchable="true"
          mode="multi"
        />
      </div>
      <div class="small text-muted">
        Select as many pricing options as you want
      </div>
      <button
        class="xpl-button xpl-button--primary"
        @click.stop="commitCondition"
        :disabled="!selected_pricing_options.length"
      >
        Save
      </button>
    </form>
  </div>
</template>
<script>
import EventBus from '@/event-bus';
import * as api from '@/api';

export default {
  props: ['uuid', 'rule', 'goal'],
  data() {
    return {
      pricing_options: [],
      selected_pricing_options: [],
    };
  },
  created() {
    this.fetchPricingOptions();

    if (this.rule && this.rule.length && this.rule[0].pricing_options) {
      this.selected_pricing_options = this.rule[0].pricing_options;
    }
  },
  computed: {
    pricingChoices() {
      return this.pricing_options.map((p) => ({
        label: p.name,
        value: p,
      }));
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
    commitCondition(event) {
      const target = event.target || event.srcElement;
      target.disabled = true;
      target.innerHTML = 'Loading...';

      const payload = {
        condition: {
          uuid: this.uuid,
          quick: true,
        },
        comparison: null,
        purchase: true,
        purchase_type: 'specific',
        pricing_options: this.selected_pricing_options,
        timeframe: this.goal ? 'entering_campaign' : 'all',
        service_categories: [],
        revenue_categories: [],
        relative_days: null,
        start_date: null,
        end_date: null,
        misc: {
          filtering: false,
        },
      };

      if (this.goal) {
        payload.type = 'goal';
      }

      EventBus.$emit('condition.commit', payload);
    },
  },
};
</script>
<style lang="scss" scoped>
.condition label {
  color: #1d364b;
  margin-bottom: 0.75rem;
  font-weight: 400;
  font-size: 1rem;
}

.btn-bb-primary {
  margin-top: 1.5rem;
}

.small.text-muted {
  margin-top: 0.5rem;
}
</style>
