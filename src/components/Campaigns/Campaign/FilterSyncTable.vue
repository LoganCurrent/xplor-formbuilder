<template>
  <div class="filters">
    <xpl-button
      class="filter-button"
      variant="secondary"
      @click.prevent="openDropdown"
      >Filter
      <ApolloIcon :icon="is_dropdown_open ? 'chevron-up' : 'chevron-down'" />
    </xpl-button>
    <xpl-dropdown v-if="is_dropdown_open" open v-click-away="hideDropdown">
      <xpl-dropdown-option
        label="Synced Accounts"
        slot="options"
        :selected="type === 'synced'"
        @click="selectFilterType('synced')"
      ></xpl-dropdown-option>
      <xpl-dropdown-option
        label="Unsynced Accounts"
        slot="options"
        :selected="type === 'unsynced'"
        @click="selectFilterType('unsynced')"
      ></xpl-dropdown-option>
      <xpl-dropdown-option
        label="Has Live Rules or Content"
        slot="options"
        :selected="type === 'has-live'"
        @click="selectFilterType('has-live')"
      ></xpl-dropdown-option>
      <xpl-dropdown-option
        label="Has Paused Rules or Content"
        slot="options"
        :selected="type === 'has-paused'"
        @click="selectFilterType('has-paused')"
      ></xpl-dropdown-option>
    </xpl-dropdown>
  </div>
</template>

<script>
import EventBus from '@/event-bus';

export default {
  data() {
    return {
      is_dropdown_open: false,
      type: '',
    };
  },
  methods: {
    openDropdown() {
      this.is_dropdown_open = true;
    },
    hideDropdown() {
      this.is_dropdown_open = false;
    },
    selectFilterType(type) {
      this.is_dropdown_open = false;
      this.$store.dispatch('campaigns/deselectAllAccounts');
      if (type === this.type) {
        this.type = '';
      } else {
        this.type = type;
      }
      EventBus.$emit('filter_type.changed', this.type);
    },
  },
};
</script>
<style scoped lang="scss">
.filters {
  position: relative;
}
xpl-dropdown {
  width: 240px;
  right: 0;
  top: 50px;
}
xpl-dropdown-option {
  font-weight: 400;
}

::v-deep(.filter-button button) {
  border-style: solid;
}
</style>
