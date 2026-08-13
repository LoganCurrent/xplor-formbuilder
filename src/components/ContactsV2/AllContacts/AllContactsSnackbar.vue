<template>
  <div>
    <ApolloToolbar
      v-if="!isPollingWithSelectedContacts"
      :selectedItemCount="selectedItemsCount"
    >
      <template #actions-left>
        <ApolloPopover
          position="bottom-middle"
          :isOpen="isTagSelectDropdownOpen"
          @update:isOpen="isTagSelectDropdownOpen = $event"
          v-if="!isArchived"
        >
          <template #trigger>
            <ApolloButton variant="secondary" size="sm">
              Tag Management
              <ApolloIcon icon="chevron-down" />
            </ApolloButton>
          </template>
          <ul class="menu-options">
            <button @click="openTagModal('tag')">Add Tag</button>
            <button @click="openTagModal('untag')">Remove Tag</button>
          </ul>
        </ApolloPopover>

        <ApolloPopover
          position="bottom-middle"
          :isOpen="isEmailOptInDropdownOpen"
          @update:isOpen="isEmailOptInDropdownOpen = $event"
          v-if="!selectedEverything && !isArchived"
        >
          <template #trigger>
            <ApolloButton variant="secondary" size="sm">
              Email Subscription Status
              <ApolloIcon icon="chevron-down" />
            </ApolloButton>
          </template>
          <ul class="menu-options">
            <button @click="openSubscriptionModal('subscribe')">
              Subscribe to Email
            </button>
            <button @click="openSubscriptionModal('unsubscribe')">
              Unsubscribe from Email
            </button>
          </ul>
        </ApolloPopover>
      </template>

      <template #actions-right>
        <ApolloButton
          variant="secondary"
          state="neutral"
          size="sm"
          @click="openArchiveModal"
          v-if="!selectedEverything && !isArchived"
        >
          <ApolloIcon icon="trash" />
          Archive
        </ApolloButton>

        <ApolloButton
          variant="secondary"
          state="neutral"
          size="sm"
          @click="openUnarchiveModal"
          v-if="!selectedEverything && isArchived"
        >
          <ApolloIcon icon="arrow-rotate-anticlockwise-1" />
          Unarchive
        </ApolloButton>
      </template>
    </ApolloToolbar>

    <ArchiveSelectedContactModal
      :isOpen="showArchiveModal"
      :selectedCount="Object.keys(selectedContacts).length"
      :isLoading="loadingState.archiving"
      @confirmArchivingContacts="archiveSelectedContacts"
      @cancelArchivingContacts="closeArchiveModal"
    />

    <UnArchiveSelectedContactModal
      :isOpen="showUnarchiveModal"
      :selectedCount="Object.keys(selectedContacts).length"
      :isLoading="loadingState.unarchiving"
      @confirmUnarchivingContacts="unarchiveSelectedContacts"
      @cancelUnarchivingContacts="closeUnarchiveModal"
    />
    <ManageContactSubscriptionModal
      :isOpen="showSubscriptionModal"
      :action="subscriptionModalAction"
      :selectedCount="Object.keys(selectedContacts).length"
      :isLoading="loadingState.togglingSubscription"
      @confirmEmailOptIn="toggleEmailSubscription"
      @cancelEmailOptIn="closeSubscriptionModal"
    />

    <ManageContactTagModal
      :isOpen="showTagModal"
      :action="tagModalAction"
      :contactIds="Object.keys(selectedContacts)"
      :allContacts="selectedEverything"
      :totalContacts="totalContacts"
      @close="closeTagModal"
      @success="handleTagSuccess"
    />
  </div>
</template>

<script setup>
import {
  removeContacts,
  subscribeContacts,
  unsubscribeContacts,
  unarchiveContacts,
} from '@/api/contacts.api';
import { unarchiveContactsStatus } from '@/api';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';
import ApolloPopover from '@/components/lib/ApolloPopover.vue';
import ApolloToolbar from '@/components/lib/ApolloToolbar.vue';
import ArchiveSelectedContactModal from './ArchiveSelectedContactModal.vue';
import ManageContactSubscriptionModal from './ManageContactSubscriptionModal.vue';
import ManageContactTagModal from './ManageContactTagModal.vue';
import UnArchiveSelectedContactModal from './UnArchiveSelectedContactModal.vue';
import {
  reactive,
  ref,
  inject,
  computed,
  onMounted,
  onBeforeUnmount,
  watch,
} from 'vue';
import { captureException } from '@sentry/vue';

const props = defineProps({
  selectedContacts: {
    type: Object,
    required: true,
  },
  selectedEverything: {
    type: Boolean,
    required: false,
    default: false,
  },
  refreshCallback: {
    type: Function,
    required: true,
  },
  totalContacts: {
    type: Number,
    required: true,
  },
  isArchived: {
    type: Boolean,
    required: true,
  },
});

const emit = defineEmits(['unselectAll', 'pollingStatusChange', 'stopPolling']);

const isTagSelectDropdownOpen = ref(false);
const isEmailOptInDropdownOpen = ref(false);
const showArchiveModal = ref(false);
const showSubscriptionModal = ref(false);
const subscriptionModalAction = ref('subscribe');
const showTagModal = ref(false);
const tagModalAction = ref('tag');
const { addToast } = inject('toastService');
const showUnarchiveModal = ref(false);

// Polling state
const unarchivePollingTimeoutId = ref(null);
const unarchivePollingStatus = ref(null);
const initialProcessingTotal = ref(null);
const isPollingWithSelectedContacts = ref(false);
const previousSuccessCount = ref(0);
const unarchivingContactIds = ref([]);

const loadingState = reactive({
  archiving: false,
  unarchiving: false,
  togglingSubscription: false,
});

const openArchiveModal = () => {
  showArchiveModal.value = true;
};

const closeArchiveModal = () => {
  showArchiveModal.value = false;
};

const archiveSelectedContacts = async () => {
  const contactIds = Object.keys(props.selectedContacts);
  let archiveSucceeded = false;
  try {
    loadingState.archiving = true;
    await removeContacts(contactIds);
    archiveSucceeded = true;
    await props.refreshCallback();
    addToast({
      title: 'Contact(s) successfully archived.',
      variant: 'success',
    });
  } catch (err) {
    captureException(err, {
      tags: {
        feature: 'all-contacts',
        flow: 'archive',
      },
    });
    addToast({
      title: 'Error Archiving Contacts',
      caption: err,
      variant: 'warning',
    });
  } finally {
    showArchiveModal.value = false;
    loadingState.archiving = false;
    if (archiveSucceeded) {
      emit('unselectAll');
    }
  }
};

const openUnarchiveModal = () => {
  showUnarchiveModal.value = true;
};

const closeUnarchiveModal = () => {
  showUnarchiveModal.value = false;
};

const extractStatusIds = (apiStatus) => {
  const processing = apiStatus?.processing || {};
  const failed = apiStatus?.failed || {};
  return {
    processingIds: Object.keys(processing).map(Number),
    failedIds: Object.keys(failed).map(Number),
  };
};

const transformStatusToPollingStatus = (apiStatus, allContactIds = []) => {
  const { processingIds, failedIds } = extractStatusIds(apiStatus);
  const isFullIdsMode =
    Array.isArray(allContactIds) && allContactIds.length > 0;

  let successIds;
  let totalIds;

  if (isFullIdsMode) {
    successIds = allContactIds.filter(
      (id) => !processingIds.includes(id) && !failedIds.includes(id)
    );
    totalIds = allContactIds;
  } else {
    const totalCount =
      initialProcessingTotal.value !== null
        ? initialProcessingTotal.value
        : apiStatus?.processing_count + (apiStatus?.failed_count || 0);

    const successCount = Math.max(
      0,
      totalCount - processingIds.length - failedIds.length
    );

    successIds = successCount > 0 ? Array(successCount).fill(0) : [];
    totalIds = totalCount > 0 ? Array(totalCount).fill(0) : [];
  }

  return {
    success: successIds,
    failed: failedIds,
    total: totalIds,
    completed_at: apiStatus?.processing_count === 0 ? new Date() : null,
  };
};

const clearPollingState = () => {
  if (unarchivePollingTimeoutId.value) {
    clearTimeout(unarchivePollingTimeoutId.value);
    unarchivePollingTimeoutId.value = null;
  }
  unarchivePollingStatus.value = null;
  isPollingWithSelectedContacts.value = false;
  initialProcessingTotal.value = null;
  unarchivingContactIds.value = [];
  emitPollingStatus();
};

const emitPollingStatus = () => {
  emit('pollingStatusChange', {
    status: unarchivePollingStatus.value,
    isPollingWithSelectedContacts: isPollingWithSelectedContacts.value,
    unarchivingContactIds: unarchivingContactIds.value,
  });
};

const stopPolling = () => {
  clearPollingState();
  emit('stopPolling');
};

const pollUnarchiveStatus = async (options = {}) => {
  const {
    contactIds = null,
    pollDelay = 2000,
    isSelectedContactsMode = false,
    shouldShowCompletionMessages = true,
    shouldClearSelection = false,
    shouldClearAfterDelay = false,
  } = options;

  if (isSelectedContactsMode && contactIds) {
    isPollingWithSelectedContacts.value = true;
    unarchivingContactIds.value = contactIds.map(Number);
  }

  const checkStatus = async (resolve, reject) => {
    try {
      const status = await unarchiveContactsStatus(contactIds || []);
      const processingCount = status?.processing_count || 0;
      const failedCount = status?.failed_count || 0;

      unarchivePollingStatus.value = transformStatusToPollingStatus(
        status,
        contactIds || []
      );

      if (unarchivePollingStatus.value?.success) {
        const currentSuccessCount = unarchivePollingStatus.value.success.length;
        if (currentSuccessCount > previousSuccessCount.value) {
          await props.refreshCallback(false);
        }
        previousSuccessCount.value = currentSuccessCount;
      }

      emitPollingStatus();

      if (processingCount === 0) {
        if (shouldShowCompletionMessages) {
          if (failedCount > 0) {
            addToast({
              title: 'Unarchive Completed with Errors',
              caption: `${failedCount} contact(s) failed to unarchive.`,
              variant: 'warning',
            });
          } else {
            addToast({
              title: `${unarchivePollingStatus.value.success.length} contact(s) have been unarchived.`,
              variant: 'success',
            });
          }
        }

        unarchivePollingTimeoutId.value = null;

        if (isSelectedContactsMode) {
          isPollingWithSelectedContacts.value = false;
          unarchivingContactIds.value = [];
          if (shouldClearSelection) {
            emit('unselectAll');
          }
          emitPollingStatus();
        }

        if (shouldClearAfterDelay) {
          setTimeout(() => {
            unarchivePollingStatus.value = null;
            initialProcessingTotal.value = null;
            emitPollingStatus();
          }, 2000);
        } else {
          unarchivePollingStatus.value = null;
          emitPollingStatus();
        }

        await props.refreshCallback();
        previousSuccessCount.value = 0;

        resolve();
      } else {
        unarchivePollingTimeoutId.value = setTimeout(
          () => checkStatus(resolve, reject),
          pollDelay
        );
      }
    } catch (err) {
      captureException(err, {
        tags: {
          feature: 'all-contacts',
          flow: 'unarchive-poll',
        },
      });
      addToast({
        title: 'Error checking unarchive status',
        caption: err,
        variant: 'warning',
      });
      clearPollingState();
      reject(err);
    }
  };

  return new Promise((resolve, reject) => {
    checkStatus(resolve, reject);
  });
};

const pollUnarchiveStatusWithSelectedContacts = async (contactIds) => {
  return pollUnarchiveStatus({
    contactIds,
    isSelectedContactsMode: true,
    shouldShowCompletionMessages: true,
    shouldClearSelection: true,
  });
};

const pollUnarchiveStatusFromProcessing = async () => {
  return pollUnarchiveStatus({
    shouldClearAfterDelay: true,
    shouldShowCompletionMessages: false,
  });
};

const checkInitialUnarchiveStatus = async () => {
  try {
    const status = await unarchiveContactsStatus();
    if (!status) {
      return;
    }

    const processingCount = status?.processing_count || 0;
    const failedCount = status?.failed_count || 0;

    if (processingCount > 0 || failedCount > 0) {
      initialProcessingTotal.value = processingCount;
      unarchivePollingStatus.value = transformStatusToPollingStatus(status);
      emitPollingStatus();
      pollUnarchiveStatusFromProcessing();
    }
  } catch (err) {
    captureException(err, {
      tags: {
        feature: 'all-contacts',
        flow: 'unarchive-initial-status',
      },
    });
    addToast({
      title: 'Error Checking Initial Unarchive Status',
      caption: err,
      variant: 'warning',
    });
  }
};

const unarchiveSelectedContacts = async () => {
  const contactIds = Object.keys(props.selectedContacts);

  showUnarchiveModal.value = false;

  if (unarchivePollingTimeoutId.value) {
    clearTimeout(unarchivePollingTimeoutId.value);
    unarchivePollingTimeoutId.value = null;
  }

  const contactIdsArray = contactIds.map(Number);
  unarchivePollingStatus.value = {
    success: [],
    failed: [],
    total: contactIdsArray,
    completed_at: null,
  };
  isPollingWithSelectedContacts.value = true;
  unarchivingContactIds.value = contactIdsArray;
  emitPollingStatus();

  try {
    const response = await unarchiveContacts(contactIds);
    const queuedCount = response?.count;

    if (queuedCount && queuedCount > 1) {
      await pollUnarchiveStatusWithSelectedContacts(contactIds);
    } else {
      unarchivePollingStatus.value = null;
      isPollingWithSelectedContacts.value = false;
      unarchivingContactIds.value = [];
      emitPollingStatus();

      addToast({
        title: response?.message || 'Contacts have been unarchived.',
        variant: 'success',
      });

      emit('unselectAll');
      await props.refreshCallback();
    }
  } catch (err) {
    unarchivePollingStatus.value = null;
    isPollingWithSelectedContacts.value = false;
    unarchivingContactIds.value = [];
    emitPollingStatus();
    captureException(err, {
      tags: {
        feature: 'all-contacts',
        flow: 'unarchive',
      },
    });
    addToast({
      title: 'Error Unarchiving Contacts',
      caption: err,
      variant: 'warning',
    });
  }
};

onMounted(() => {
  if (props.isArchived) {
    checkInitialUnarchiveStatus();
  }
});

onBeforeUnmount(() => {
  if (unarchivePollingTimeoutId.value) {
    clearTimeout(unarchivePollingTimeoutId.value);
    unarchivePollingTimeoutId.value = null;
  }
});

watch(
  () => props.isArchived,
  (newValue) => {
    if (newValue) {
      checkInitialUnarchiveStatus();
    } else {
      clearPollingState();
    }
  }
);

defineExpose({ stopPolling });

/**
 * Update email subscription status for contacts
 */
const openSubscriptionModal = (action) => {
  subscriptionModalAction.value = action;
  isEmailOptInDropdownOpen.value = false;
  showSubscriptionModal.value = true;
};

const closeSubscriptionModal = () => {
  showSubscriptionModal.value = false;
};

const toggleEmailSubscription = async () => {
  const contactIds = Object.keys(props.selectedContacts);
  const isSubscribing = subscriptionModalAction.value === 'subscribe';
  try {
    loadingState.togglingSubscription = true;
    const apiAction = isSubscribing ? subscribeContacts : unsubscribeContacts;
    const response = await apiAction(contactIds);
    await props.refreshCallback();
    addToast({
      title: 'Email Subscription Updated',
      caption: response.message,
      variant: 'success',
    });
  } catch (err) {
    captureException(err, {
      tags: {
        feature: 'all-contacts',
        flow: 'email-subscription',
      },
    });
    addToast({
      title: 'Error Updating Subscription',
      caption: err,
      variant: 'warning',
    });
  } finally {
    showSubscriptionModal.value = false;
    loadingState.togglingSubscription = false;
  }
};

const openTagModal = (action) => {
  tagModalAction.value = action;
  isTagSelectDropdownOpen.value = false;
  showTagModal.value = true;
};

const closeTagModal = () => {
  showTagModal.value = false;
};

const handleTagSuccess = async () => {
  await props.refreshCallback();
  emit('unselectAll');
};

const selectedItemsCount = computed(() =>
  props.selectedEverything
    ? props.totalContacts
    : Object.keys(props.selectedContacts).length
);
</script>

<style scoped>
xpl-toolbar ::v-deep .toolbar {
  box-shadow: 0 0.25rem 0.5rem rgba(0, 0, 0, 0.5);
}

.menu-options {
  padding: 0.5rem 0;
  font-size: 0.875rem;
  width: 16.6rem;
}
.menu-options li,
.menu-options button {
  display: flex;
  align-items: center;
  padding: 0.75rem;
  width: 100%;
  text-align: left;
  cursor: pointer;

  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }
  svg {
    margin-left: auto;
  }
}

.menu-options li:hover,
.menu-options button:hover {
  background-color: var(--xpl-color-gray-100);
}

:deep .xpl-popover__content {
  z-index: 100;
  border-radius: 0.5rem;
  background-color: var(--xpl-color-gray-0);
  box-shadow:
    0 4px 6px -1px #302d3b1a,
    0 2px 4px -1px #302d3b0d;
  color: var(--xpl-color-gray-900);
  border: 1px solid var(--xpl-color-gray-400);
  padding: 0;
}
</style>
