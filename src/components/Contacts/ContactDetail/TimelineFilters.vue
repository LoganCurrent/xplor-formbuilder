<template>
  <div class="dropdown-container" v-click-away.stop="closeFilters">
    <button
      :class="[
        filtersDropdown
          ? 'active xpl-button xpl-button--secondary'
          : 'xpl-button xpl-button--secondary',
        'filters-button',
      ]"
      @click.stop="toggleFiltersDropdown"
      :disabled="!hasEvents && !selectedFilters.length"
    >
      <ApolloIcon icon="sliders-3" />
      <span>Filters</span>
      <span v-if="selectedFilters.length > 0">
        - {{ selectedFilters.length }}</span
      >
      <ApolloIcon v-if="filtersDropdown" icon="chevron-up" />
      <ApolloIcon v-else icon="chevron-down" />
    </button>
    <div
      :class="[
        'filters-dropdown',
        'dropdown-menu',
        'dropdown-menu-right',
        filtersDropdown ? 'show' : '',
      ]"
    >
      <button
        :disabled="selectedFilters.length === 0"
        @click="clearFilters"
        class="btn clear-filters"
      >
        Clear all
      </button>
      <hr style="margin: 0" />
      <div
        :class="['dropdown-item', 'filter-option']"
        v-for="filter in timelineFilters"
        :key="filter.id"
      >
        <div class="filter-item" @click="toggleFilter(filter)">
          <input
            class="xpl-checkbox"
            type="checkbox"
            :checked="isFilterSelected(filter)"
            name="filterCheckbox"
            :id="filter.id"
          />
          <span>{{ filter.label }}</span>
        </div>
      </div>
    </div>
  </div>
</template>
<script>
import TIMELINE_FILTERS from './timelineFilterValues';

export default {
  props: ['selectedFilters', 'hasEvents', 'clearFilters', 'toggleFilter'],
  data() {
    return {
      filtersDropdown: false,
      timelineFilters: TIMELINE_FILTERS,
    };
  },
  methods: {
    toggleFiltersDropdown() {
      this.filtersDropdown = !this.filtersDropdown;
    },
    isFilterSelected(option) {
      if (this.selectedFilters.includes(option)) {
        return true;
      }
      return false;
    },
    closeFilters() {
      this.filtersDropdown = false;
    },
  },
};
</script>
<style lang="scss" scoped>
.dropdown-container {
  position: relative;
  display: flex;
  flex-direction: row-reverse;
  top: 1rem;
}

.filters-dropdown {
  margin-top: 0.5rem;
  width: 310px;
  right: 0;
  left: auto;
}

.filters-button {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  justify-content: space-evenly;
}

.filter-option {
  font-size: 14px;
  padding: 0.75rem;
  color: #272431;
  margin: 0;
}

.filter-item {
  display: flex;
  gap: 0.5rem;
  cursor: pointer;
}

.clear-filters {
  width: 100%;
  font-size: 0.75rem;
  text-align: left;
  color: #6923f4;
  background-color: #ffff;
  cursor: pointer;
}

.clear-filters:disabled {
  background-color: #f8f9fa;
  color: #6a6d7d;
}
</style>
