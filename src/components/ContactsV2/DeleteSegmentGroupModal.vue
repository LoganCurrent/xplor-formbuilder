<template>
  <ApolloModal
    :isOpen="modelValue"
    size="medium"
    variant="default"
    @modalClosed="closeModal"
    data-testid="delete-segment-group-modal"
  >
    <template #title>
      <h2>Deletion Confirmation</h2>
    </template>
    <template #body>
      <h3>
        Please select one of the following deletion options. This action can not
        be undone.
      </h3>

      <SegmentUsageDisplay
        v-if="shouldShowSegmentUsage"
        :segments-usage="segmentUsage?.segments_usage || []"
        :is-loading="isLoadingUsage"
      />

      <div class="checkbox-container" data-test-id="child-accounts-checkbox">
        <ApolloChoicelist
          :key="`choice-list-${modelValue}`"
          name="choices-list-delete-type"
          :choices="choices"
          v-model="deleteType"
        />
        <div
          v-if="shouldShowChildAccountsCheckbox"
          class="child-accounts-section"
        >
          <xpl-divider />
          <ApolloCheckbox
            v-model="syncDeletionToChildAccounts"
            :disabled="isDeleting"
            description="Selecting this option will delete the selection above in all synced child accounts"
            data-test-id="apply-to-children-input"
          >
            Apply this selection to synced child accounts
          </ApolloCheckbox>
        </div>
      </div>
    </template>
    <template #secondary>
      <ApolloButton
        data-testid="delete-segment-group-cancel-button"
        variant="secondary"
        @click.stop="closeModal"
        :disabled="isDeleting"
      >
        Cancel
      </ApolloButton>
    </template>
    <template #primary>
      <ApolloButton
        data-testid="create-button"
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
import { ref, watch, onMounted, getCurrentInstance, computed } from 'vue';
import ApolloModal from '../lib/ApolloModal.vue';
import ApolloChoicelist from '../lib/ApolloChoicelist.vue';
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
  groupId: {
    type: [String, Number],
    default: null,
  },
});

const emit = defineEmits(['update:modelValue', 'input', 'deleteSegmentGroup']);

const deleteType = ref(null);
const syncDeletionToChildAccounts = ref(false);
const isLoadingUsage = ref(false);
const segmentUsage = ref(null);

const { proxy: app } = getCurrentInstance();

const isHQ = computed(() => app?.$store?.getters?.isHQ);

const isDeleteDisabled = computed(() => {
  if (props.isDeleting || isLoadingUsage.value) {
    return true;
  }

  if (!deleteType.value) {
    return true;
  }

  if (
    isHQ.value &&
    segmentUsage.value?.has_usage &&
    deleteType.value === 'group_and_segments'
  ) {
    return true;
  }

  return false;
});

const shouldShowSegmentUsage = computed(() => {
  return (
    isHQ.value &&
    (isLoadingUsage.value ||
      (segmentUsage.value?.has_usage &&
        deleteType.value === 'group_and_segments'))
  );
});

const shouldShowChildAccountsCheckbox = computed(() => {
  return props.hasChildAccounts && deleteType.value;
});

const closeModal = () => {
  deleteType.value = null;
  syncDeletionToChildAccounts.value = false;
  segmentUsage.value = null;
  isLoadingUsage.value = false;
  emit('update:modelValue', false);
  emit('input', false);
};

const choices = [
  {
    label: 'Delete only this segment group',
    description:
      'All segments associated with this segment group will remain in your account. Only the group will be deleted.',
    value: 'group_only',
  },
  {
    label: 'Delete this segment group and all segments',
    description:
      'This will delete both the segment group and its associated segments',
    value: 'group_and_segments',
  },
];

const fetchSegmentUsage = async () => {
  if (!isHQ.value) {
    return;
  }

  isLoadingUsage.value = true;
  try {
    const response = await api.checkSegmentUsage(null, props.groupId);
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
  if (isDeleteDisabled.value) {
    return;
  }
  emit('deleteSegmentGroup', {
    deleteType: deleteType.value,
    syncDeletionToChildAccounts: syncDeletionToChildAccounts.value,
  });
};

watch(deleteType, (newValue) => {
  if (newValue === 'group_and_segments') {
    fetchSegmentUsage();
  } else {
    segmentUsage.value = null;
    isLoadingUsage.value = false;
  }
});

onMounted(() => {
  deleteType.value = null;
  syncDeletionToChildAccounts.value = false;
});

watch(
  () => props.modelValue,
  (newValue) => {
    if (newValue && deleteType.value === 'group_and_segments') {
      fetchSegmentUsage();
    }
  },
  { immediate: true }
);

watch(
  () => props.modelValue,
  (newValue) => {
    if (newValue) {
      deleteType.value = null;
      syncDeletionToChildAccounts.value = false;
      segmentUsage.value = null;
      isLoadingUsage.value = false;
    }
  }
);
</script>

<style scoped>
.xpl-button.delete-button :deep(button) {
  background: var(--background-action-negative-default, #c2210f);
  border-color: var(--background-action-negative-default, #c2210f);
  color: var(--text-inverse, #fff);
}

.checkbox-container {
  margin-top: 20px;
}

.child-accounts-section {
  margin-top: 20px;
}

h3 {
  font-size: 0.875rem;
  font-weight: 500;
  color: #111827;
  line-height: 1.4;
  margin: 0 0 20px 0;
}
</style>
