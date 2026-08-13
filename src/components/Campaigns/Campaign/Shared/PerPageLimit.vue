<template>
  <div class="per-page">
    <div class="label">Rows per page:</div>
    <div class="limit-select">
      <div>{{ perPage }}</div>
      <ApolloIcon
        :icon="is_dropdown_open ? 'chevron-up' : 'chevron-down'"
        @click="openDropdown"
      />
    </div>
    <xpl-dropdown v-if="is_dropdown_open" open v-click-away="hideDropdown">
      <xpl-dropdown-option
        v-for="option in options"
        :key="option"
        :label="option"
        slot="options"
        :selected="perPage === option"
        @click="selectLimit(option)"
      ></xpl-dropdown-option>
    </xpl-dropdown>
  </div>
</template>
<script>
export default {
  props: ['perPage', 'options'],
  emits: ['change-limit'],
  data() {
    return {
      is_dropdown_open: false,
    };
  },
  methods: {
    selectLimit(limit) {
      this.is_dropdown_open = false;
      this.$emit('change-limit', limit);
    },
    openDropdown() {
      this.is_dropdown_open = true;
    },
    hideDropdown() {
      this.is_dropdown_open = false;
    },
  },
};
</script>
<style scoped lang="scss">
.per-page {
  display: flex;
  width: fit-content;
  position: relative;
  align-items: center;
  .label {
    font-size: 12px;
  }
}

.limit-select {
  display: flex;
  padding-left: 10px;
}
:deep(xpl-icon) {
  cursor: pointer;
}
xpl-dropdown {
  width: 50px;
  right: 0;
  top: 45px;
}
</style>
