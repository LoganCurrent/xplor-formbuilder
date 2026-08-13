<template>
  <apollo-modal
    :is-open="isOpen"
    size="sm"
    variant="danger"
    @modalClosed="onCancel"
  >
    <template #title>
      <div class="modal-title">
        <xpl-icon
          size="24"
          icon="triangle-warning"
          class="warning-icon"
        ></xpl-icon
        >Unarchive Contacts
      </div>
    </template>

    <template #body>
      <div class="modal-body-content">
        <p class="confirmation-text">
          Are you sure you want to unarchive selected
          {{ selectedCount }} contact{{ selectedCount === 1 ? '' : 's' }}?
        </p>
      </div>
    </template>

    <template #secondary>
      <apollo-button
        variant="secondary"
        @click="onCancel"
        :disabled="isLoading"
      >
        Cancel
      </apollo-button>
    </template>

    <template #primary>
      <apollo-button
        type="primary"
        state="warning"
        @click="onConfirm"
        :loading="isLoading"
        data-testid="primary-action"
      >
        Unarchive
      </apollo-button>
    </template>
  </apollo-modal>
</template>

<script setup>
import ApolloModal from '../../lib/ApolloModal.vue';
import ApolloButton from '../../lib/ApolloButton.vue';

defineProps({
  isOpen: { type: Boolean, required: true },
  selectedCount: { type: Number, default: 0 },
  isLoading: { type: Boolean, default: false },
});

const emit = defineEmits([
  'confirmUnarchivingContacts',
  'cancelUnarchivingContacts',
]);

function onConfirm() {
  emit('confirmUnarchivingContacts');
}

function onCancel() {
  emit('cancelUnarchivingContacts');
}
</script>

<style scoped>
.modal-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.confirmation-text {
  color: #374151;
  font-size: 0.875rem;
  margin: 0;
}

:deep(.xpl-modal__dialog) {
  width: 37.5rem !important;
  height: 11.5rem !important;
}

:deep(.xpl-modal__footer) {
  margin-top: 3rem;
}

.warning-icon {
  color: #c2210f;
}
</style>
