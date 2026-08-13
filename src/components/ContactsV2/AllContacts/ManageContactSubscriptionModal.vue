<template>
  <apollo-modal
    :is-open="isOpen"
    size="sm"
    variant="danger"
    @modalClosed="onCancel"
  >
    <template #title>
      <div class="modal-title">{{ actionText }} Contacts</div>
    </template>

    <template #body>
      <div class="emailoptin-body">
        <p class="confirmation-text">
          Are you sure you want to {{ actionText.toLowerCase() }} selected
          {{ selectedCount }} contact{{ selectedCount === 1 ? '' : 's' }}
        </p>
      </div>
    </template>

    <template #secondary>
      <apollo-button variant="secondary" @click="onCancel"
        >Cancel</apollo-button
      >
    </template>

    <template #primary>
      <apollo-button
        type="primary"
        @click="onConfirm"
        :loading="isLoading"
        data-testid="primary-action"
      >
        {{ actionText }}
      </apollo-button>
    </template>
  </apollo-modal>
</template>

<script setup>
import { computed } from 'vue';
import ApolloModal from '../../lib/ApolloModal.vue';
import ApolloButton from '../../lib/ApolloButton.vue';

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  selectedCount: { type: Number, default: 0 },
  action: { type: String, required: true }, // 'subscribe' or 'unsubscribe'
  isLoading: { type: Boolean, default: false },
});

const emit = defineEmits(['confirmEmailOptIn', 'cancelEmailOptIn']);

const actionText = computed(() =>
  props.action === 'subscribe' ? 'Subscribe' : 'Unsubscribe'
);

function onConfirm() {
  emit('confirmEmailOptIn');
}
function onCancel() {
  emit('cancelEmailOptIn');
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
</style>
