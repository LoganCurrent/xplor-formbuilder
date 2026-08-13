<template>
  <BbCard class="bb-card">
    <div class="display-small">Available Locations</div>
    <BrandbotTable :data="locations.data" :sticky="true">
      <BrandbotTableColumn prop="id" label="ID" width="100px" />
      <BrandbotTableColumn label="Name" width="300px">
        <template #default="{ row }">
          {{ row.attributes.name }}
        </template>
      </BrandbotTableColumn>
      <BrandbotTableColumn align="right" label="Link to Account" width="200px">
        <template #default="scope">
          <ApolloToggle
            v-model="scope.row.connect"
            active-text="Link to Account"
          />
        </template>
      </BrandbotTableColumn>
    </BrandbotTable>
    <ApolloButton
      variant="primary"
      @click.stop="connectLocations"
      :loading="loading"
      :disabled="!connectedLocations.length"
      >Continue</ApolloButton
    >
  </BbCard>
</template>
<script>
import { MTLinkLocations } from '@/api';
import EventBus from '@/event-bus';

export default {
  props: ['locations'],
  data() {
    return {
      loading: false,
    };
  },
  methods: {
    connectLocations() {
      if (!this.connectedLocations.length) {
        this.$message({
          type: 'error',
          message: 'At least one location must be linked.',
        });
        return;
      }

      this.loading = true;
      const payload = {
        location_ids: this.connectedLocations.map((l) => l.id),
      };

      MTLinkLocations(payload)
        .then((response) => {
          this.loading = false;
          this.$message({ type: 'success', message: response });
          EventBus.$emit('signup.vendor.done', 'marianatek');
        })
        .catch((err) => {
          this.loading = false;
          this.$message({ type: 'error', message: err });
        });
    },
  },
  computed: {
    isPaginated() {
      if (
        this.locations.meta.pagination.count >
        this.locations.meta.pagination.per_page
      ) {
        return true;
      }

      return false;
    },
    connectedLocations() {
      return this.locations.data.filter((l) => l.connect);
    },
  },
};
</script>
<style lang="scss" scoped>
.bb-card {
  max-width: none;
  width: auto;
}

.bb-table-container {
  margin: 1rem 0;
  max-height: 500px;
  overflow-y: scroll;
}
</style>
