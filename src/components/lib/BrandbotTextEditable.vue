<template>
  <div class="display-text-container" v-if="!isEditing" @click="startEditing">
    <span class="display-text-value">
      {{ modelValue || placeholder }}
    </span>
    <ApolloIcon
      :class="{ 'display-on-hover': !isEditIconAlwaysVisible }"
      icon="pen-2"
      data-testid="pencil-icon"
    />
  </div>
  <div v-else class="text-editing-container">
    <input
      class="bb-text-editable-input"
      ref="inputRef"
      v-model="editedText"
      @blur="restoreOriginalIfInvalid"
      @keydown.enter="finishEditing"
      @keydown.esc="cancelEditing"
      :minlength="minLength"
      :maxlength="maxLength"
    />

    <div class="editing-action-buttons">
      <ApolloButton variant="secondary" @click="cancelEditing" size="xs">
        Cancel
      </ApolloButton>
      <ApolloButton
        variant="primary"
        @click="finishEditing"
        :disabled="!isValid"
        size="xs"
      >
        Save
      </ApolloButton>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, nextTick, computed } from 'vue';
import ApolloButton from './ApolloButton.vue';
import ApolloIcon from './ApolloIcon.vue';

const props = defineProps({
  modelValue: {
    type: String,
    default: '',
  },
  // placeholder to be shown when the text is empty
  placeholder: {
    type: String,
    default: 'Click to edit',
  },
  // minimum length of the text
  minLength: {
    type: Number,
    default: 3,
  },
  // maximum length of the text
  maxLength: {
    type: Number,
    default: 150,
  },
  // if true, the edit icon will always be visible
  editIconAlwaysVisible: {
    type: Boolean,
    default: false,
  },
});
const emit = defineEmits(['onSave', 'update:modelValue', 'input']);

const isEditing = ref(false);
const editedText = ref(props.modelValue ?? '');
const inputRef = ref(null);

watch(
  () => props.modelValue,
  (val) => (editedText.value = val ?? '')
);

/**
 * Check if the edited text is valid based on min/max length
 */
const isValid = computed(() => {
  const text = editedText.value ?? '';
  return text.length >= props.minLength && text.length < props.maxLength;
});

/**
 * show edit icon if `value` prop is not provided
 * if the prop editIconAlwaysVisible is true, then it should always be visible
 */
const isEditIconAlwaysVisible = computed(() => {
  return props.editIconAlwaysVisible || !props.modelValue;
});

function startEditing() {
  isEditing.value = true;
  // we need to wait till the input node is mounted
  nextTick(() => {
    inputRef.value?.focus();
    inputRef.value?.select();
  });
}

function finishEditing() {
  if (isValid.value) {
    isEditing.value = false;
    if (editedText.value !== props.modelValue) {
      emit('onSave', editedText.value);
      emit('update:modelValue', editedText.value);
      emit('input', editedText.value);
    }
  }
}

function cancelEditing() {
  editedText.value = props.modelValue ?? '';
  isEditing.value = false;
}

const restoreOriginalIfInvalid = () => {
  if (!isValid.value) cancelEditing();
};
</script>

<style scoped>
xpl-icon {
  color: var(--xpl-color-purple-500);
  &.display-on-hover {
    display: none;
  }
}

.display-text-container {
  display: inline-flex;
  gap: 0.5rem;
  align-items: center;
  cursor: pointer;
  border-bottom: 1px dashed transparent;
  transition: border-color 0.2s;
  white-space: nowrap;
}

.display-text-container:hover {
  border-bottom: 1px dashed var(--xpl-color-purple-500);
  xpl-icon.display-on-hover {
    display: block;
  }
}

.text-editing-container {
  display: inline-block;
  input {
    border: none;
    outline: none;
    font: inherit;
    background: transparent;
    padding: 0 0 2px 0;
    transition: border-color 0.2s;
    border-bottom: 2px solid var(--xpl-color-purple-700);
    field-sizing: content;
    min-width: 3ch;
  }

  input:focus {
    border-bottom-color: var(--xpl-color-purple-700);
  }

  input:invalid {
    border-bottom-color: var(--xpl-color-red-400);
  }

  .editing-action-buttons {
    display: inline-flex;
    gap: 0.5rem;
    margin-left: 1rem;
    white-space: nowrap;
    xpl-button {
      line-height: 1;
    }
  }
}
</style>
