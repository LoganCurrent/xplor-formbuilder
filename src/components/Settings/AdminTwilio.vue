<template>
  <div>
    <div class="card">
      <div class="card-header card-header-merged card-header-secondary">
        Twilio Settings
      </div>
      <div class="card-body">
        <ApolloButton variant="primary" @click.stop="activate"
          >Activate SMS</ApolloButton
        >
        <div class="title">Assigned Phone Numbers</div>
        <div class="phones">
          <div class="small" v-for="phone in phones" :key="phone">
            <a :href="'tel:' + phone" target="_blank">{{ phone }}</a>
          </div>
        </div>

        <div class="title" style="margin-top: 1rem">Billed Usage</div>
        <div v-for="item in total" :key="item.description">
          <label
            >{{ item.description }}
            {{
              item.count ? '(' + item.count + ' ' + item.count_unit + ')' : ''
            }}</label
          >
          <div class="small">{{ item.price }} {{ item.price_unit }}</div>
        </div>
      </div>
    </div>
    <BbCard class="bb-card">
      <div class="display-medium">SMS Usage per month</div>
      <BrandbotTable :data="stats.monthly" style="width: 100%" v-if="stats">
        <BrandbotTableColumn prop="month" label="Date" width="150px" />
        <BrandbotTableColumn prop="count" label="Count" width="100px" />
      </BrandbotTable>
    </BbCard>
  </div>
</template>
<script>
import * as api from '@/api';

export default {
  data() {
    return {
      phones: [],
      total: [],
      stats: null,
    };
  },
  created() {
    this.getTwilioData();
  },
  methods: {
    getTwilioData() {
      api
        .getTwilioData()
        .then((response) => {
          this.phones = response.phones;
          this.total = response.total;
          this.stats = response.stats;
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    activate() {
      api
        .activateSMS()
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.card-body .title {
  font-size: 0.875rem;
  font-weight: 700;
  line-height: 1.43;
  color: rgb(29, 54, 75);
  margin-bottom: 0.25rem;
}

.bb-card {
  margin-top: 1rem;
}
</style>
