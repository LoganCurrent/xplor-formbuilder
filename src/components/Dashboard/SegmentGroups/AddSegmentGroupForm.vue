<template>
  <div class="container">
    <div class="form-container">
      <xpl-input
        placeholder="Enter segment group name"
        v-model="query"
        ref="campaignSearch"
        clearable
        :label.attr="'Create segment group'"
        @input="handleInput"
      ></xpl-input>
      <button
        :disabled="!query"
        class="xpl-button xpl-button--primary"
        @click="handleSave"
      >
        Save
      </button>
    </div>
  </div>
</template>
<script>
import * as api from '@/api';

export default {
  props: ['fetchListGroups', 'showAddSegmentGroupForm'],
  emits: ['closeAddSegmentGroupForm'],
  data() {
    return {
      query: '',
    };
  },
  methods: {
    handleSave() {
      const payload = {
        name: this.query,
      };

      api
        .newListGroup(payload)
        .then((response) => {
          this.$message({ type: 'success', message: response.message });
          this.fetchListGroups();
          this.$emit('closeAddSegmentGroupForm');
        })
        .catch((err) => {
          this.$message({ type: 'error', message: err });
        });
    },
    handleInput(e) {
      this.query = e.target.value;
    },
  },
};
</script>

<style lang="scss" scoped>
.container {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 0;
}
.form-container {
  display: flex;
  flex-direction: row;
  padding: 0;
  gap: 1rem;
  align-items: flex-end;

  .xpl-input {
    width: 100%;
  }

  .xpl-button {
    height: 45px;
  }
}
</style>
