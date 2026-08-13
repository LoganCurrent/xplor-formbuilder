<template>
  <div style="padding: 40px">
    <div class="bb-row" style="margin-bottom: 2rem">
      <div class="bb-col" style="width: 50%">
        <h2>Franchise Data</h2>
      </div>
      <div style="width: 50%" class="text-right bb-col">
        <ApolloButton
          variant="primary"
          state="warning"
          @click.stop="syncVendor"
          :loading="syncLoading"
          v-if="$store.getters.contextAccount.is_child"
          >Sync Vendor Data</ApolloButton
        >
      </div>
    </div>

    <BBForm @submit.prevent>
      <BBFormItem>
        <ApolloInput v-model="query" placeholder="Search..." />
      </BBFormItem>
    </BBForm>

    <ApolloTabs v-model="activeType">
      <ApolloTab v-for="type in available_types" :key="type" :target="type">
        {{ $filters.humanType(type) }}
      </ApolloTab>
    </ApolloTabs>

    <FranchiseDataPoint v-if="activeType" :type="activeType" :query="query" />
  </div>
</template>
<script>
import { getVendorDataTypes, syncVendorData } from '@/api';
import FranchiseDataPoint from './FranchiseDataPoint.vue';
export default {
  components: {
    FranchiseDataPoint,
  },
  data() {
    return {
      available_types: [],
      types: [],
      loading: false,
      activeType: null,
      syncLoading: false,
      query: '',
      data: null,
    };
  },
  created() {
    this.fetchDataTypes();
  },
  methods: {
    selectTab(tab) {
      this.activeType = tab.name;
    },
    setEditable(type) {
      this.available_types = this.available_types.map((t) =>
        t === type ? { ...t, edit: !t.edit } : t
      );
    },
    syncVendor() {
      this.syncLoading = true;
      syncVendorData()
        .then(() => {
          this.$message({ type: 'success', message: 'Sync is finished.' });
          this.syncLoading = false;
        })
        .catch((err) => {
          this.syncLoading = false;
          this.$message({ type: 'error', message: err });
        });
    },
    fetchDataTypes(type = '') {
      this.loading = true;
      this.syncLoading = true;
      getVendorDataTypes(type)
        .then((response) => {
          this.available_types = response.types;
          this.activeType = this.available_types[0];
          this.loading = false;
          this.syncLoading = false;
        })
        .catch((err) => {
          this.loading = false;
          this.syncLoading = false;
          this.$message({ type: 'error', message: err });
        });
    },
  },
};
</script>
<style lang="scss" scoped>
.bb-card + .bb-card {
  margin-top: 2rem;
}
</style>
