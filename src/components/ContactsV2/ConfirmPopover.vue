<template>
  <span
    v-if="store.getters.userPreferences[props.preferenceName]"
    @click.stop="props.actionCallback"
  >
    <slot></slot>
  </span>
  <ApolloPopover
    position="bottom-left"
    display="arrow"
    :isOpen="isConfirmShown"
    @update:isOpen="isConfirmShown = $event"
    v-else
  >
    <template #trigger>
      <span @click="evaluateDontShowAgainPreference">
        <slot></slot>
      </span>
    </template>

    <div class="confirm-pop">
      <div class="confirm-message">{{ props.message }}</div>

      <ApolloCheckbox
        v-if="props.preferenceName"
        v-model="dontShowAgain"
        label="Don't show me this again"
      />

      <div class="actions">
        <ApolloButton
          variant="secondary"
          @click="isConfirmShown = false"
          size="sm"
        >
          {{ props.dismissText }}
        </ApolloButton>
        <ApolloButton
          :state.attr="props.actionType"
          @click="onConfirm"
          size="sm"
        >
          {{ props.actionText }}
        </ApolloButton>
      </div>
    </div>
  </ApolloPopover>
</template>
<script setup>
import { ref } from 'vue';
import ApolloPopover from '../lib/ApolloPopover.vue';
import ApolloButton from '../lib/ApolloButton.vue';
import ApolloCheckbox from '../lib/ApolloCheckbox.vue';
import store from '@/store';

const props = defineProps({
  // confirm message to be shown
  message: {
    type: String,
    required: true,
  },
  // action type, directly maps to Apollo button's 'state' prop
  actionType: {
    type: String,
    default: 'neutral',
  },
  // Action button text
  actionText: {
    type: String,
    default: 'Confirm',
  },
  // dismiss button text
  dismissText: {
    type: String,
    default: 'Cancel',
  },
  // callback to be triggered when action button is clicked
  actionCallback: {
    required: true,
    type: Function,
  },
  // a unique preference name, to control whether we want to show the popover again
  preferenceName: {
    default: null,
    type: String,
  },
});

const isConfirmShown = ref(false);
const dontShowAgain = ref(false);

const evaluateDontShowAgainPreference = () => {
  if (props.preferenceName) {
    dontShowAgain.value = store.getters.userPreferences[props.preferenceName];
    if (dontShowAgain.value) props.actionCallback();
  }
};

const onConfirm = () => {
  if (props.preferenceName && dontShowAgain.value) {
    store.dispatch('setUserPreference', {
      [props.preferenceName]: dontShowAgain.value,
    });
  }
  props.actionCallback();
};
</script>
<style scoped>
.confirm-pop {
  width: 20rem;
  padding: 1rem;

  display: flex;
  flex-direction: column;
  gap: 1rem;

  .confirm-message {
    font-size: 0.875rem;
  }

  .actions {
    display: flex;
    justify-content: space-between;
    gap: 0.5rem;

    xpl-button {
      flex: 1;
    }
    :deep.xpl-button button {
      width: 100%;
      font-weight: 600;
    }
  }
  xpl-checkbox {
    color: var(--xpl-color-gray-600);
  }
}
</style>
