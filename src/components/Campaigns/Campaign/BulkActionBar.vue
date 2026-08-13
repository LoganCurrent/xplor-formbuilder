<template>
  <div class="toolbar dark">
    <XplCheckbox
      :model-value="selectedCampaignCount"
      :disabled="isDisabled"
      @change="$emit('unselectAll')"
    />
    <span class="selected-count">{{ selectedCampaignCount }} Selected</span>
    <span class="divider"></span>

    <ApolloSelect
      v-for="config in dropdownConfigs"
      :key="config.placeholder"
      :placeholder="config.placeholder"
      :choices="config.options"
      :disabled="config.disabled || isDisabled"
      :value-key="config.valueKey"
      @change="(value) => handleInputChange(config.modelKey, value)"
    />
  </div>
</template>

<script>
import { DROPDOWN_CONFIGS } from './Helpers/campaignSyncedTableConstants';
import XplCheckbox from '@/components/lib/XplCheckbox.vue';

export default {
  name: 'BulkActionBar',
  components: {
    XplCheckbox,
  },
  props: {
    selectedCampaignCount: {
      type: Number,
      default: 0,
    },
    hasUnsyncedAccounts: {
      type: Boolean,
      default: false,
    },
    hasContentItems: {
      type: Boolean,
      default: false,
    },
    loading: {
      type: Boolean,
      default: false,
    },
    pollingLoading: {
      type: Boolean,
      default: false,
    },
  },
  emits: ['filter-change', 'unselectAll'],
  data() {
    return {
      filters: {
        sync_filter: null,
        access_filter: null,
        rule_status_filter: null,
        content_status_filter: null,
      },
    };
  },
  computed: {
    isDisabled() {
      return this.loading || this.pollingLoading;
    },
    dropdownConfigs() {
      const configsCopy = JSON.parse(JSON.stringify(DROPDOWN_CONFIGS));

      return configsCopy.map((config) => {
        const isSyncFilter = config.modelKey === 'sync_filter';
        const isRuleStatusFilter = config.modelKey === 'rule_status_filter';
        const isContentStatusFilter =
          config.modelKey === 'content_status_filter';

        if (this.hasUnsyncedAccounts) {
          config.disabled = !isSyncFilter;

          if (isSyncFilter) {
            config.options.forEach((option) => {
              option.disabled = option.value !== 'rules_and_content';
            });
          }
        } else {
          if (isSyncFilter) {
            config.options.forEach((option) => {
              option.disabled = ![
                'rules_and_content',
                'content_only',
                'entry_rules_only',
                'exit_rules_only',
              ].includes(option.value);
            });
          }
        }

        // Disable only content-only options when no content items exist
        if (!this.hasContentItems) {
          if (isSyncFilter) {
            config.options.forEach((option) => {
              if (option.value === 'content_only') {
                option.disabled = true;
              }
            });
          }

          if (isRuleStatusFilter || isContentStatusFilter) {
            config.options.forEach((option) => {
              if (option.value === 'content') {
                option.disabled = true;
              }
            });
          }
        }

        return config;
      });
    },
  },
  methods: {
    handleInputChange(modelKey, value) {
      if (this.isDisabled) return;
      this.filters[modelKey] = value;
      this.onFilterChange(modelKey, value);
    },
    onFilterChange(filterKey, value) {
      if (this.isDisabled) return;
      if (filterKey === 'sync_filter') {
        this.$store.dispatch('campaigns/setLastSelectedSyncOption', value);
      }
      this.$emit('filter-change', { filterKey, value });
    },
    onFilterClear(filterKey) {
      if (this.isDisabled) return;
      this.filters[filterKey] = null;
      this.$emit('filter-change', { filterKey, value: null });
    },
  },
};
</script>

<style lang="scss" scoped>
.toolbar {
  display: flex;
  align-items: center;
  background-color: var(--xpl-color-gray-900);
  padding: 10px 17px;
  color: #fff;
  font-family: sans-serif;
  gap: 16px;

  .selected-count {
    font-weight: 500;
    font-size: var(--xpl-size-font-title-5);
    white-space: nowrap;
    flex-shrink: 0;
  }

  .divider {
    width: 1px;
    height: 2rem;
    background-color: var(--xpl-color-gray-400);
  }
}

::v-deep .xpl-select {
  min-width: 220px;
}
</style>
