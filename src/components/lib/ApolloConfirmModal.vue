<template>
  <ApolloModal
    :is-open="confirmStore.state.visible"
    size="medium"
    variant="default"
    @modalClosed="onClose"
  >
    <template #title>
      <div class="apollo-confirm-title">
        <ApolloIcon
          v-if="confirmStore.state.type === 'warning'"
          icon="triangle-warning"
          size="24"
        />
        {{ confirmStore.state.title }}
      </div>
    </template>
    <template #body>
      <p class="apollo-confirm-message">
        {{ confirmStore.state.message }}
      </p>

      <ApolloInput
        v-if="confirmStore.state.verification"
        :label="`Type '${confirmStore.state.verification}' to confirm`"
        v-model.trim="verificationInput"
        :placeholder="confirmStore.state.verification"
        autocomplete="off"
        data-testid="apollo-confirm-verification-input"
        @keyup.enter="onConfirmKeydown"
      />
    </template>
    <template #secondary>
      <ApolloButton
        variant="secondary"
        @click="onCancel"
        data-testid="apollo-confirm-cancel"
      >
        {{ confirmStore.state.cancelText }}
      </ApolloButton>
    </template>
    <template #primary>
      <ApolloButton
        :disabled="!canConfirm"
        @click="onConfirm"
        data-testid="apollo-confirm-ok"
      >
        {{ confirmStore.state.confirmText }}
      </ApolloButton>
    </template>
  </ApolloModal>
</template>

<script>
import ApolloModal from '@/components/lib/ApolloModal.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import ApolloInput from '@/components/lib/ApolloInput.vue';
import { confirmStore } from '@/utils/apollo-confirm-plugin.js';

export default {
  name: 'ApolloConfirmModal',
  components: {
    ApolloModal,
    ApolloButton,
    ApolloInput,
  },
  data() {
    return {
      confirmStore,
      verificationInput: '',
    };
  },
  computed: {
    canConfirm() {
      if (!confirmStore.state.verification) return true;
      return this.verificationInput === confirmStore.state.verification;
    },
  },
  watch: {
    'confirmStore.state.visible': {
      handler(visible) {
        if (visible) {
          this.verificationInput = '';
        }
      },
    },
  },
  methods: {
    onConfirm() {
      if (!this.canConfirm) return;
      confirmStore.resolve();
    },
    onConfirmKeydown() {
      if (this.canConfirm) {
        this.onConfirm();
      }
    },
    onCancel() {
      this.verificationInput = '';
      confirmStore.reject();
    },
    onClose() {
      this.verificationInput = '';
      confirmStore.reject();
    },
  },
};
</script>

<style scoped>
.apollo-confirm-message {
  white-space: pre-wrap;
}
.apollo-confirm-title {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.apollo-confirm-title ::v-deep xpl-icon {
  color: var(--xpl-color-red-500);
}
</style>
