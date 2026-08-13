<template>
  <section
    class="accounts-section"
    :class="{ 'accounts-section--disabled': interactionDisabled }"
  >
    <h3 class="section-heading">Child accounts</h3>

    <div v-if="accounts.length" class="accounts-container">
      <div class="accounts-action-container">
        <ApolloCheckbox
          class="accounts-select-all"
          data-testid="segment-hq-sync-select-all-checkbox"
          :model-value="allRowsSelected"
          :indeterminate="isIndeterminate"
          :disabled="interactionDisabled"
          @change="(checked) => handleToggleSelect(accountIds, checked)"
        >
          {{ selectAllLabel }}
        </ApolloCheckbox>
        <span class="selection-info">{{ selectionSummary }}</span>
        <button
          type="button"
          class="clear-selection-button"
          :class="{ 'has-selection': selectedCount > 0 }"
          :disabled="selectedCount === 0 || interactionDisabled"
          @click="handleUnselectEverything"
        >
          Clear
        </button>
      </div>

      <xpl-divider />

      <div class="accounts-list-content">
        <div
          v-for="row in accounts"
          :key="row.id"
          class="account-item"
          data-testid="segment-hq-sync-account-row"
        >
          <ApolloCheckbox
            class="account-checkbox"
            :model-value="Boolean(selectedAccounts[row.id])"
            :disabled="interactionDisabled"
            @change="(checked) => handleToggleSelect([row.id], checked)"
          >
            <span class="account-row-label">
              <span class="account-name">{{ row.name }}</span>
              <ApolloTooltip
                v-if="row.is_synced"
                :text="syncedBadgeTooltip"
                position="top-middle"
                data-testid="segment-hq-sync-synced-badge-tooltip"
              >
                <ApolloBadge
                  variant="success"
                  class-name="synced-badge"
                  data-testid="segment-hq-sync-synced-indicator"
                >
                  Synced
                </ApolloBadge>
              </ApolloTooltip>
            </span>
          </ApolloCheckbox>
        </div>
      </div>
    </div>

    <div
      v-else-if="!loadingAccounts"
      class="empty-state"
      data-testid="segment-hq-sync-empty"
    >
      <ApolloIcon icon="magnifier" :size="20" />
      <p>
        {{
          hasActiveSearch
            ? 'No accounts match your search.'
            : 'No accounts available.'
        }}
      </p>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue';
import ApolloBadge from '@/components/lib/ApolloBadge.vue';
import ApolloCheckbox from '@/components/lib/ApolloCheckbox.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';
import ApolloTooltip from '@/components/lib/ApolloTooltip.vue';
import { SYNCED_BADGE_TOOLTIPS } from './constants';

const props = defineProps({
  accounts: {
    type: Array,
    default: () => [],
  },
  totalAccounts: {
    type: Number,
    default: 0,
  },
  selectedAccounts: {
    type: Object,
    default: () => ({}),
  },
  loadingAccounts: {
    type: Boolean,
    default: false,
  },
  hasActiveSearch: {
    type: Boolean,
    default: false,
  },
  allRowsSelected: {
    type: Boolean,
    default: false,
  },
  isIndeterminate: {
    type: Boolean,
    default: false,
  },
  accountIds: {
    type: Array,
    default: () => [],
  },
  selectionSummary: {
    type: String,
    default: 'None selected',
  },
  selectedCount: {
    type: Number,
    default: 0,
  },
  interactionDisabled: {
    type: Boolean,
    default: false,
  },
  syncTargetType: {
    type: String,
    required: true,
    validator: (value) => ['segment', 'segment_group'].includes(value),
  },
});

const emit = defineEmits(['toggle-select', 'unselect-everything']);

const selectAllLabel = computed(() =>
  props.allRowsSelected ? 'Deselect all' : 'Select all'
);

const syncedBadgeTooltip = computed(
  () => SYNCED_BADGE_TOOLTIPS[props.syncTargetType]
);

const handleToggleSelect = (accountIds, checked) => {
  if (props.interactionDisabled) {
    return;
  }

  emit('toggle-select', accountIds, checked);
};

const handleUnselectEverything = () => {
  if (props.interactionDisabled) {
    return;
  }

  emit('unselect-everything');
};
</script>

<style scoped>
.section-heading {
  margin: 0 0 0.75rem;
  color: var(--xpl-color-text-primary-lm);
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.25rem;
}

.accounts-section {
  display: flex;
  flex-direction: column;
}

.accounts-section--disabled {
  pointer-events: none;
  opacity: 0.6;
}

.accounts-container {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.accounts-list-content {
  padding: 0.125rem 0.25rem 0;
}

.account-item {
  padding: 0.375rem 0.5rem;
  border-radius: 0.375rem;
  transition: background-color 0.15s ease;
}

.account-item:hover {
  background-color: var(--xpl-color-gray-100);
}

.account-row-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  width: 100%;
  min-width: 0;
}

.account-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: var(--xpl-color-text-primary-lm);
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 2rem 1rem;
  border: 1px dashed var(--xpl-color-gray-400);
  border-radius: 0.5rem;
  color: var(--xpl-color-text-subdued-lm);
  text-align: center;
}

.empty-state p {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.25rem;
}
</style>

<!-- Unscoped: checkbox layout inside teleported slideout content -->
<style>
.accounts-container .accounts-action-container {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-height: 1.25rem;
  padding-left: 0.125rem;
  box-sizing: border-box;
  position: relative;
}

.accounts-container xpl-checkbox.accounts-select-all {
  flex-shrink: 0;
}

.accounts-container .selection-info {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  color: var(--xpl-color-text-subdued-lm);
  font-size: 0.875rem;
  line-height: 1.25rem;
  pointer-events: none;
}

.accounts-container .clear-selection-button {
  flex-shrink: 0;
  margin-left: auto;
  display: inline-flex;
  align-items: center;
  padding: 0;
  border: none;
  background: none;
  color: var(--xpl-color-text-subdued-lm);
  cursor: pointer;
  font-size: 0.875rem;
  line-height: 1.25rem;
  text-decoration: underline;
  text-underline-offset: 2px;
  text-decoration-thickness: 1px;
  text-decoration-color: var(--xpl-color-text-subdued);
  transition: color 0.2s ease;
}

.accounts-container .clear-selection-button.has-selection {
  color: var(--xpl-color-purple-700);
}

.accounts-container .clear-selection-button:hover:not(:disabled) {
  color: var(--xpl-color-purple-700);
}

.accounts-container .clear-selection-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  pointer-events: none;
}

.accounts-action-container xpl-checkbox.accounts-select-all {
  display: inline-flex !important;
  align-items: center !important;
  margin: 0 !important;
}

.accounts-action-container xpl-checkbox.accounts-select-all input.xpl-checkbox {
  position: relative;
  top: 0;
  margin: 0;
}

.accounts-action-container xpl-checkbox.accounts-select-all label.xpl-label {
  display: inline-flex !important;
  align-items: center;
  width: auto !important;
  margin: 0;
  padding-bottom: 0 !important;
  font-size: 0.875rem;
  line-height: 1.25rem;
}

.account-item xpl-checkbox.account-checkbox {
  display: inline-flex !important;
  align-items: center !important;
  margin: 0 !important;
  width: 100%;
  box-sizing: border-box;
}

.account-item xpl-checkbox.account-checkbox input.xpl-checkbox {
  position: relative;
  top: 0;
  left: 0;
  margin: 0;
  flex-shrink: 0;
}

.account-item xpl-checkbox.account-checkbox label.xpl-label {
  display: inline-flex !important;
  align-items: center;
  width: 100% !important;
  margin: 0;
  padding-bottom: 0 !important;
  font-size: 0.875rem;
  line-height: 1.25rem;
}

.account-item xpl-badge.synced-badge {
  flex-shrink: 0;
}

.account-item
  xpl-tooltip[data-testid='segment-hq-sync-synced-badge-tooltip']
  .xpl-tooltip--top-middle {
  transform: translateX(calc(-50% - 1.25rem));
}

.account-item
  xpl-tooltip[data-testid='segment-hq-sync-synced-badge-tooltip']
  .xpl-tooltip--top-middle
  + .xpl-tooltip-arrow {
  left: calc(50% + 1.25rem);
}
</style>
