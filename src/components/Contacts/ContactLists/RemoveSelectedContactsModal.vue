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
        ></xpl-icon>
        Remove Contacts
      </div>
    </template>

    <template #body>
      <p class="confirmation-text">
        Are you sure you want to remove selected {{ selectedCount }} contact{{
          selectedCount === 1 ? '' : 's'
        }}?
      </p>
    </template>

    <template #secondary>
      <ApolloButton variant="secondary" @click="onCancel">
        Cancel
      </ApolloButton>
    </template>

    <template #primary>
      <ApolloButton variant="primary" state="warning" @click="onConfirm">
        Remove
      </ApolloButton>
    </template>
  </apollo-modal>
</template>

<script setup>
import ApolloModal from '../../lib/ApolloModal.vue';
import ApolloButton from '../../lib/ApolloButton.vue';

defineProps({
  isOpen: {
    type: Boolean,
    required: true,
  },
  selectedCount: {
    type: Number,
    default: 0,
  },
});

const emit = defineEmits(['confirmRemove', 'cancelRemove']);

const onConfirm = () => {
  emit('confirmRemove');
};

const onCancel = () => {
  emit('cancelRemove');
};
</script>

<style scoped>
.modal-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.warning-icon {
  color: #c2210f;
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
</style>
