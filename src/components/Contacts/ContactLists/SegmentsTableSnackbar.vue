<template>
  <div class="xpll-snackbar dark">
    <apollo-checkbox
      data-test-bulk-checkbox
      :model-value="selectedRows.length > 0"
      @change="$emit('unselectAll')"
    />
    <span class="selected-count-text">
      <span style="font-weight: 600">
        {{ selectedRows.length }}
      </span>
      selected
    </span>
    <div class="separator"></div>
    <div class="controls">
      <apollo-button variant="secondary" @click="$emit('addToCampaign')">
        Add to Automation
      </apollo-button>
      <div v-if="$store.getters.contextAccount.funnel_enabled">
        <ApolloSelect
          :choices="funnelOptions"
          placeholder="Funnel Management"
          @change="(action) => $emit('funnelManagement', action)"
          style="min-width: 190px"
        />
      </div>
      <ApolloSelect
        :choices="tagOptions"
        placeholder="Manage Tags"
        @change="(action) => $emit('tagManagement', action)"
        style="min-width: 190px"
      />
      <ApolloSelect
        v-if="!selectAllReal"
        :choices="subscriptionOptions"
        placeholder="Email Opt-In"
        @change="(action) => $emit('subscriptionManagement', action)"
        style="min-width: 190px"
      />
    </div>
    <apollo-Button
      v-if="!selectAllReal"
      variant="secondary"
      state="warning"
      @click="$emit('removeSelected')"
    >
      <xpl-icon :size="20" icon="trash" class="delete-icon"></xpl-icon>
      Remove Selected
    </apollo-Button>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import ApolloCheckbox from '../../lib/ApolloCheckbox.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';

const props = defineProps({
  selectedContacts: {
    type: Array,
    required: true,
  },
  selectAllReal: {
    type: Boolean,
    required: true,
  },
  totalContacts: {
    type: Number,
    required: true,
  },
});

defineEmits([
  'unselectAll',
  'addToCampaign',
  'funnelManagement',
  'tagManagement',
  'subscriptionManagement',
  'removeSelected',
]);

const selectedRows = computed(() => props.selectedContacts || []);

const funnelOptions = computed(() => [
  {
    label: `Add to Funnel Stage (${selectedRows.value.length})`,
    value: 'add',
  },
  {
    label: `Remove from Funnel Stage (${selectedRows.value.length})`,
    value: 'remove',
    disabled: props.selectAllReal,
  },
]);

const tagOptions = computed(() => [
  {
    label: `Tag Selected (${selectedRows.value.length})`,
    value: 'tag',
  },
  {
    label: `Untag Selected (${selectedRows.value.length})`,
    value: 'untag',
  },
]);

const subscriptionOptions = computed(() => [
  {
    label: `Unsubscribe Selected (${selectedRows.value.length})`,
    value: 'unsubscribe',
  },
  {
    label: `Subscribe Selected (${selectedRows.value.length})`,
    value: 'subscribe',
  },
]);
</script>

<style scoped>
.xpll-snackbar {
  display: flex;
  padding: 0.688rem 1rem;
  background-color: var(--xpl-color-gray-700);
  width: 100%;
  height: 3.438rem;
  color: var(--xpl-color-gray-0);
  display: flex;
  align-items: center;
  gap: 2rem;
  position: relative;
  box-shadow:
    0px 1px 3px rgba(0, 0, 0, 0.2),
    0px 4px 12px rgba(0, 0, 0, 0.6);
}

.xpll-snackbar .controls {
  display: flex;
  gap: 0.75rem;
  flex: 1;
}

.separator {
  height: 1.5rem;
  width: 1px;
  background-color: white;
}

.selected-count-text {
  white-space: nowrap;
  font-weight: 500;
}

.text-button {
  border: none;
  background: inherit;
  color: inherit;
  padding: 0;
  line-height: 1;
  font-size: 1rem;
}

.dark .xpl-button.sync-all-button {
  color: var(--xpl-color-gray-400);
  background-color: var(--xpl-color-gray-1000);
  border-color: var(--xpl-color-gray-600);
}
</style>
