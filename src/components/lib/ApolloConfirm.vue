<template>
  <ApolloModal :is-open="modelValue" @modalClosed="closeModal">
    <template #title>
      <div style="display: flex; align-items: center; gap: 10px">
        <ApolloIcon
          icon="triangle-warning"
          size="30"
          backgroundColor="#c2210f"
          class="icon-color"
        />
        <span>{{ title }}</span>
      </div>
    </template>
    <template #body>
      <span>{{ message }}</span>
    </template>
    <template #secondary>
      <ApolloButton variant="secondary" @click="closeModal">
        Cancel
      </ApolloButton>
    </template>
    <template #primary>
      <ApolloButton @click="onConfirm" class="my-custom-button">
        Delete
      </ApolloButton>
    </template>
  </ApolloModal>
</template>
<script setup>
import ApolloModal from './ApolloModal.vue';
import ApolloButton from './ApolloButton.vue';
import ApolloIcon from './ApolloIcon.vue';

defineProps(['modelValue', 'title', 'message']);
const emit = defineEmits(['input', 'update:modelValue', 'confirmDelete']);

const closeModal = () => {
  emit('input', false);
  emit('update:modelValue', false);
  emit('confirmDelete', false);
};

const onConfirm = () => {
  emit('confirmDelete', true);
  //closeModal();
};
</script>
<style scoped>
.xpl-button.my-custom-button :deep(button) {
  background: var(--background-action-negative-default, #c2210f);
  border-color: var(--background-action-negative-default, #c2210f);
  color: var(--text-inverse, #fff);
}
.xpl-button.my-custom-button:hover :deep(button) {
  border-color: unset;
}
.icon-color {
  color: #c2210f;
}
</style>
