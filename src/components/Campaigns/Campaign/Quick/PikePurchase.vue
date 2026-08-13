<template>
  <div class="condition">
    <BBForm>
      <label
        >Any contact who purchases any of the following products for the first
        time ever</label
      >
      <BBFormItem>
        <ApolloSelect
          v-model="selected_products"
          mode="multi"
          filterable
          placeholder="Product(s)"
          style="width: 100%"
          :choices="productChoices"
        />
      </BBFormItem>

      <BBFormItem>
        <ApolloButton
          variant="primary"
          @click.stop="commitCondition"
          :disabled="!selected_products.length"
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
    productChoices() {
      return this.products.map((product) => ({
        label: product.name,
        value: product,
      }));
    },
  },
  data() {
    return {
      products: [],
      selected_products: [],
    };
  },
  created() {
    this.fetchProducts();

    if (this.rule && this.rule.length && this.rule[0].products) {
      this.selected_products = this.rule[0].products;
    }
  },
  methods: {
    fetchProducts() {
      api
        .getPikeProducts()
        .then((response) => {
          this.products = response.products;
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
        purchased: true,
        timeframe: 'all',
        filter_purchase: true,
        time_comparison: null,
        products: this.selected_products.filter((p) => p.id),
        start_date: null,
        end_date: null,
        relative_days: null,
        types: [],
        categories: [],
      };
      EventBus.$emit('condition.commit', payload);
    },
  },
};
</script>
