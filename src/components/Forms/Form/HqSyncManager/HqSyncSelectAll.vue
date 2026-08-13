<template>
  <div class="all-selected-message">
    <template v-if="!selectedEverything">
      <span>
        All
        <span class="bold-text">{{ selectedOnPage }}</span>
        {{ entityLabel }} on this page are selected.
      </span>
      &nbsp;
      <BBLoader v-if="isLoading" height="0.5rem" width="3rem" />
      <a
        v-else
        href="#select-all"
        class="select-all-link"
        @click.prevent="handleSelectAll"
      >
        Select all
        <span class="bold-text">{{ totalAccounts }}</span>
        {{ entityLabel }}.
      </a>
    </template>
    <template v-else>
      <span class="icon-wrapper">
        <ApolloIcon icon="circle-check-1" :size="16" />
      </span>
      <span class="selected-message">
        All <span class="bold-text">{{ totalAccounts }}</span>
        {{ entityLabel }} are selected.
      </span>
      <a
        v-if="showUnselect && !isLoading"
        href="#unselect"
        class="unselect-link"
        @click.prevent="$emit('unselectAll')"
      >
        Unselect
      </a>
    </template>
  </div>
</template>

<script setup>
import * as api from '@/api';
import { computed, getCurrentInstance, ref } from 'vue';

const props = defineProps({
  selectedOnPage: {
    type: Number,
    required: true,
  },
  totalAccounts: {
    type: Number,
    required: true,
  },
  selectedEverything: {
    type: Boolean,
    required: true,
  },
  entityLabel: {
    type: String,
    default: 'accounts',
  },
  loading: {
    type: Boolean,
    default: false,
  },
  externalSelect: {
    type: Boolean,
    default: false,
  },
  showUnselect: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(['selectAccounts', 'unselectAll']);

const { proxy: app } = getCurrentInstance();
const loadingChildren = ref(false);

const isLoading = computed(() => props.loading || loadingChildren.value);

const handleSelectAll = async () => {
  if (props.externalSelect) {
    emit('selectAccounts');
    return;
  }

  try {
    loadingChildren.value = true;
    const { children } = await api.HqSyncMgmt.getAllChilds();
    emit(
      'selectAccounts',
      children.map(({ id }) => id)
    );
  } catch (error) {
    app.$message({ type: 'error', message: error });
  } finally {
    loadingChildren.value = false;
  }
};
</script>

<style scoped>
.all-selected-message {
  display: flex;
  justify-content: center;
  align-items: center;
  margin: 0.625rem 0;
  font-size: 0.875rem;
  gap: 0.25rem;
}

.icon-wrapper {
  align-self: center;
  color: var(--xpl-color-secondary-lm);
  line-height: 1;
}

.selected-message {
  white-space: normal;
}

.bold-text {
  font-weight: 600;
}

.all-selected-message a {
  color: rgb(29, 54, 75);
  cursor: pointer;
  margin-left: 0.3rem;
}

.select-all-link,
.unselect-link {
  color: #6923f4 !important;
}
</style>
