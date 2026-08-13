<template>
  <ApolloModal
    :is-open="promptStore.state.visible"
    size="medium"
    variant="default"
    @modalClosed="onClose"
  >
    <template #title>
      {{ promptStore.state.title }}
    </template>
    <template #body>
      <label class="apollo-prompt-label" :for="inputId">
        {{ promptStore.state.promptMessage }}
      </label>
      <input
        :id="inputId"
        v-model="promptStore.state.inputValue"
        type="text"
        class="apollo-prompt-input"
        :placeholder="promptStore.state.inputPlaceholder"
        data-testid="apollo-prompt-input"
        @keydown.enter.prevent="onConfirm"
        @input="promptStore.state.inputError = ''"
      />
      <p v-if="promptStore.state.inputError" class="apollo-prompt-error">
        {{ promptStore.state.inputError }}
      </p>
    </template>
    <template #secondary>
      <ApolloButton
        variant="secondary"
        @click="onCancel"
        data-testid="apollo-prompt-cancel"
      >
        {{ promptStore.state.cancelText }}
      </ApolloButton>
    </template>
    <template #primary>
      <ApolloButton @click="onConfirm" data-testid="apollo-prompt-ok">
        {{ promptStore.state.confirmText }}
      </ApolloButton>
    </template>
  </ApolloModal>
</template>

<script>
import ApolloModal from '@/components/lib/ApolloModal.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import { promptStore } from '@/utils/apollo-prompt-plugin.js';

export default {
  name: 'ApolloPromptModal',
  components: {
    ApolloModal,
    ApolloButton,
  },
  data() {
    return {
      promptStore,
      inputId: 'apollo-prompt-input-' + Math.random().toString(36).slice(2, 9),
    };
  },
  methods: {
    onConfirm() {
      const value = (promptStore.state.inputValue ?? '').trim();
      const pattern = promptStore.state.inputPattern;

      if (pattern && !pattern.test(value)) {
        promptStore.setValidationError(promptStore.state.inputErrorMessage);
        return;
      }

      promptStore.resolve(value);
    },
    onCancel() {
      promptStore.reject();
    },
    onClose() {
      promptStore.reject();
    },
  },
};
</script>

<style scoped>
.apollo-prompt-label {
  display: block;
  margin-bottom: 0.5rem;
}

.apollo-prompt-input {
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 1rem;
}

.apollo-prompt-input:focus {
  outline: none;
  border-color: #6923f4;
  box-shadow: 0 0 0 2px rgba(105, 35, 244, 0.2);
}

.apollo-prompt-error {
  margin: 0.5rem 0 0;
  color: #dc2626;
  font-size: 0.875rem;
}
</style>
