<template>
  <ApolloModal
    :isOpen="modelValue"
    size="medium"
    variant="default"
    @modalClosed="closeModal"
    data-testid="delete-segment-modal"
  >
    <template #title>
      <h2>Deletion Confirmation</h2>
    </template>
    <template #body>
      <h3>
        Are you sure you want to delete this segment? This action can not be
        undone.
      </h3>

      <SegmentUsageDisplay
        v-if="isHQ"
        :segments-usage="segmentUsage?.segments_usage || []"
        :is-loading="isLoadingUsage"
      />

      <div
        v-if="shouldShowChildAccountsCheckbox"
        class="child-accounts-section"
      >
        <ApolloCheckbox
          v-model="syncDeletionToChildAccounts"
          :disabled="isDeleting"
          description="Selecting this option will delete the segment in all synced child accounts"
          data-test-id="affect-children-input"
        >
          Delete this segment in synced child accounts
        </ApolloCheckbox>
      </div>
    </template>
    <template #secondary>
      <ApolloButton
        data-testid="delete-segment-cancel-button"
        variant="secondary"
        @click.stop="closeModal"
        :disabled="isDeleting"
      >
        Cancel
      </ApolloButton>
    </template>
    <template #primary>
      <ApolloButton
        data-testid="delete-segment-confirm-button"
        @click="handleDelete"
        :disabled="isDeleteDisabled"
        :loading="isDeleting"
        class="delete-button"
      >
        {{ isDeleting ? 'Deleting...' : 'Delete' }}
      </ApolloButton>
    </template>
  </ApolloModal>
</template>

<script setup>
import { ref, onMounted, getCurrentInstance, watch, computed } from 'vue';
import ApolloModal from '../lib/ApolloModal.vue';
import ApolloCheckbox from '../lib/ApolloCheckbox.vue';
import ApolloButton from '../lib/ApolloButton.vue';
import SegmentUsageDisplay from '../Contacts/ContactLists/SegmentUsageDisplay.vue';
import * as api from '@/api';

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
  hasChildAccounts: {
    type: Boolean,
    default: false,
  },
  isDeleting: {
    type: Boolean,
    default: false,
  },
  segmentUuid: {
    type: String,
    required: true,
  },
});

const emit = defineEmits(['update:modelValue', 'input', 'confirm']);

const syncDeletionToChildAccounts = ref(false);
const isLoadingUsage = ref(false);
const segmentUsage = ref(null);

const { proxy: app } = getCurrentInstance();

const closeModal = () => {
  emit('update:modelValue', false);
  emit('input', false);
};

const isHQ = computed(() => app?.$store?.getters?.isHQ);

const shouldShowChildAccountsCheckbox = computed(() => {
  return props.hasChildAccounts;
});

const isDeleteDisabled = computed(() => {
  return (
    props.isDeleting ||
    isLoadingUsage.value ||
    (isHQ.value && segmentUsage.value && segmentUsage.value.has_usage)
  );
});

const fetchSegmentUsage = async () => {
  if (!isHQ.value || !props.segmentUuid) {
    return;
  }

  isLoadingUsage.value = true;
  try {
    const response = await api.checkSegmentUsage(props.segmentUuid, null);
    segmentUsage.value = response;
  } catch {
    segmentUsage.value = {
      has_usage: true,
      segments_usage: [],
    };
  } finally {
    isLoadingUsage.value = false;
  }
};

const handleDelete = () => {
  emit('confirm', {
    syncDeletionToChildAccounts: syncDeletionToChildAccounts.value,
  });
};

onMounted(() => {
  syncDeletionToChildAccounts.value = false;
});

watch(
  () => props.modelValue,
  async (newValue) => {
    if (newValue && props.segmentUuid) {
      await fetchSegmentUsage();
    }
  },
  { immediate: true }
);
</script>

<style scoped>
.xpl-button.delete-button :deep(button) {
  background: var(--background-action-negative-default, #c2210f);
  border-color: var(--background-action-negative-default, #c2210f);
  color: var(--text-inverse, #fff);
}

h3 {
  font-size: 0.875rem;
  font-weight: 500;
  color: #111827;
  line-height: 1.4;
  margin: 0 0 20px 0;
}

.child-accounts-section {
  margin-top: 20px;
}
</style>
