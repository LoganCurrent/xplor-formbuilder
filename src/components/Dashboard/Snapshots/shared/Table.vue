<template>
  <div class="xpl-table-container">
    <table class="xpl-table xpl-table--freeze">
      <thead>
        <th v-for="header in headers" :key="header.key">
          <div class="table-header" @click="sortTable(header.key)">
            <div>{{ header.label }}</div>
            <xpl-icon
              v-if="sortField === header.key"
              :icon="sortOrder === 'desc' ? 'arrow-up' : 'arrow-down'"
            />
          </div>
        </th>
      </thead>
      <tbody>
        <tr v-if="loading" class="loading-row">
          <td class="loading-cell" :colspan="headers.length">
            <div class="loading-content">
              <BBLoader height="2rem" width="2rem" />
            </div>
          </td>
        </tr>
        <tr v-else v-for="(columns, index) in data" :key="index">
          <td v-for="column in columns">{{ column }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
<script>
export default {
  name: 'ContactsCreatedDetail',
  props: ['headers', 'data', 'loading'],
  emits: ['sort-changed'],
  data() {
    return {
      sortField: null,
      sortOrder: null,
      page: null,
    };
  },
  methods: {
    sortTable(key) {
      if (this.sortField !== key) {
        this.sortField = key;
        this.sortOrder = 'asc';
      } else {
        this.sortOrder = this.sortOrder === 'asc' ? 'desc' : null;
        if (!this.sortOrder) this.sortField = null;
      }
      this.$emit('sort-changed', {
        sortOrder: this.sortOrder,
        sortField: this.sortField,
      });
    },
  },
};
</script>

<style scoped lang="scss">
.xpl-table-container {
  position: relative;
}

.loading-row {
  background: rgba(255, 255, 255, 0.9);
}

.loading-cell {
  text-align: center;
  padding: 2rem;
  height: 30rem;
}

.loading-content {
  display: flex;
  justify-content: center;
  align-items: center;
}

.table-header {
  display: flex;
  justify-content: space-between;
  cursor: pointer;
}

th {
  width: 50%;
}
td {
  width: 50%;
}
</style>
