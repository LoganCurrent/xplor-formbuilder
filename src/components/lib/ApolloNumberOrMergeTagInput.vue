<template>
  <div class="number-merge-tag-input" :class="inputClass">
    <div class="input-wrapper">
      <label v-if="label" class="xpl-input-label">{{ label }}</label>
      <div class="input-container" :class="{ 'no-error-border': !error }">
        <ApolloInput
          ref="inputRef"
          type="text"
          :model-value="displayValue"
          @input="handleInput"
          @keydown="handleKeydown"
          :placeholder="placeholder"
          :disabled="disabled || (exclusiveMergeTag && !!selectedTag)"
          :error="error"
        />
        <ApolloButton
          v-if="hasValue"
          type="button"
          variant="subtle"
          size="xs"
          state="neutral"
          iconOnly
          @click="$emit('clear')"
        >
          <ApolloIcon icon="circle-xmark" />
        </ApolloButton>
      </div>
      <ApolloDropdown
        :is-open="showDropdown"
        :close-on-select="true"
        @isOpenChange="(isOpen) => (showDropdown = isOpen)"
        v-if="showDropdown && !disabled && !(exclusiveMergeTag && selectedTag)"
      >
        <ApolloDropdownOption
          v-for="tag in filteredMergeTags"
          :key="tag.identifier"
          :onClick="() => selectMergeTag(tag)"
        >
          <span class="option-label">{{ tag.label }}</span>
          <span v-if="tag.value" class="option-value">{{ tag.value }}</span>
        </ApolloDropdownOption>
      </ApolloDropdown>
    </div>
    <div v-if="description" class="input-description">{{ description }}</div>
    <div v-if="selectedTag" class="selected-tag">
      Using merge tag: <strong>[%{{ selectedTag.identifier }}%]</strong>
    </div>
  </div>
</template>
<script setup>
import { computed, ref } from 'vue';
import ApolloDropdown from '@/components/lib/ApolloDropdown.vue';
import ApolloDropdownOption from '@/components/lib/ApolloDropdownOption.vue';
import ApolloInput from '@/components/lib/ApolloInput.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';

const props = defineProps({
  modelValue: {
    type: [String, Number],
    default: undefined,
  },
  mergeTags: {
    type: Array,
    default: () => [],
  },
  type: {
    type: String,
    default: 'number',
    validator: (value) => ['number', 'string'].includes(value),
  },
  placeholder: {
    type: String,
    default: 'Enter a value or type [% for merge tags',
  },
  label: {
    type: String,
    default: undefined,
  },
  description: {
    type: String,
    default: undefined,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  error: {
    type: String,
    default: null,
  },
  exclusiveMergeTag: {
    type: Boolean,
    default: false,
  },
  inputClass: {
    type: String,
    default: '',
  },
});
const emit = defineEmits(['input', 'update:modelValue', 'change', 'clear']);

const showDropdown = ref(false);
const inputRef = ref(null);
const searchText = ref('');

const selectedTag = computed(() => {
  const val = props.modelValue;
  if (typeof val === 'string' && val.startsWith('[%') && val.endsWith('%]')) {
    const identifier = val.substring(2, val.length - 2).trim();
    return props.mergeTags.find((tag) => tag.identifier === identifier) || null;
  }

  if (props.type === 'number') {
    return props.mergeTags.find((tag) => tag.identifier === val) || null;
  }

  return null;
});

const hasValue = computed(() => {
  const val = props.modelValue;
  const isSet = (v) => v !== null && v !== undefined && v !== '';

  if (
    props.type === 'number' ||
    (props.type === 'string' && props.exclusiveMergeTag)
  ) {
    return selectedTag.value ? true : isSet(val);
  }

  return !!val;
});

const displayValue = computed(() => {
  const val = props.modelValue;
  if (props.type === 'number') {
    if (selectedTag.value) {
      const tagValue = selectedTag.value.value;
      return tagValue !== null && tagValue !== undefined && tagValue !== ''
        ? String(tagValue)
        : '';
    }
    if (val !== null && val !== undefined && val !== '') {
      return String(val);
    }
    return null;
  }

  if (props.type === 'string' && props.exclusiveMergeTag && selectedTag.value) {
    const tagValue = selectedTag.value.value;
    return tagValue !== null && tagValue !== undefined && tagValue !== ''
      ? String(tagValue)
      : '';
  }

  if (val) {
    return String(val);
  }
  return null;
});

const filteredMergeTags = computed(() => {
  if (!searchText.value) {
    return props.mergeTags;
  }
  const search = searchText.value.toLowerCase();
  return props.mergeTags.filter(
    (tag) =>
      tag.identifier.toLowerCase().includes(search) ||
      tag.label.toLowerCase().includes(search)
  );
});

const isValidNumber = (value) => {
  if (!value) return true;
  if (selectedTag.value) return true;
  if (props.type === 'string') return true;

  if (
    typeof value === 'string' &&
    value.startsWith('[%') &&
    value.endsWith('%]')
  ) {
    return true;
  }

  const num = parseFloat(value);
  return !Number.isNaN(num);
};

const handleInput = (newValue) => {
  const input = inputRef.value?.$el?.querySelector('input');
  const cursorPos = input?.selectionStart ?? newValue.length;

  // Extract text after the last [%
  const lastBracketIndex = newValue.lastIndexOf('[%');
  if (lastBracketIndex !== -1) {
    const textAfterBracket = newValue.substring(
      lastBracketIndex + 2,
      cursorPos
    );
    // Only consider it a search if we haven't closed the tag yet
    const hasClosingBracket = newValue
      .substring(lastBracketIndex)
      .includes('%]');
    if (!hasClosingBracket) {
      searchText.value = textAfterBracket;
      showDropdown.value = true;
    } else {
      searchText.value = '';
      showDropdown.value = false;
    }
  } else {
    searchText.value = '';
    showDropdown.value = false;
  }

  if (isValidNumber(newValue)) {
    emit('update:modelValue', newValue);
    emit('input', newValue);
    emit('change', newValue);
  }
};

const handleKeydown = (event) => {
  if (props.type === 'string') {
    return;
  }

  const allowedKeys = [
    'Backspace',
    'Delete',
    'Escape',
    'Enter',
    'Tab',
    'ArrowLeft',
    'ArrowRight',
    'ArrowUp',
    'ArrowDown',
    '.',
  ];
  const isNumber = event.key >= '0' && event.key <= '9';
  const isLetter = /^[a-zA-Z]$/.test(event.key);
  const isMergeTagChar = ['[', '%', ']', '_', '-', ' '].includes(event.key);

  if (
    allowedKeys.includes(event.key) ||
    (isNumber && props.type === 'number') ||
    (isLetter && props.type === 'string') ||
    isMergeTagChar ||
    event.ctrlKey ||
    event.metaKey
  ) {
    return;
  }

  event.preventDefault();
};

const selectMergeTag = (tag) => {
  let newValue;
  const formattedMergeTag = `[%${tag.identifier}%]`;

  if (props.type === 'string') {
    if (props.exclusiveMergeTag) {
      newValue = formattedMergeTag;
    } else {
      const currentValue = String(props.modelValue || '');
      const lastBracketIndex = currentValue.lastIndexOf('[%');

      if (lastBracketIndex !== -1) {
        newValue =
          currentValue.substring(0, lastBracketIndex) + formattedMergeTag;
      } else {
        newValue = currentValue + formattedMergeTag;
      }
    }
  }

  if (props.type === 'number') {
    newValue = tag.identifier;
  }

  emit('update:modelValue', newValue);
  emit('input', newValue);
  emit('change', newValue);
  searchText.value = '';
  showDropdown.value = false;
  inputRef.value?.$el?.querySelector('input')?.focus();
};

defineExpose({
  get showDropdown() {
    return showDropdown.value;
  },
  set showDropdown(value) {
    showDropdown.value = value;
  },
  inputRef,
  selectedTag,
  displayValue,
  handleInput,
  selectMergeTag,
  searchText,
  filteredMergeTags,
});
</script>
<style scoped>
.number-merge-tag-input {
  width: 100%;
}

.input-wrapper {
  display: flex;
  flex-direction: column;
  width: 100%;
  position: relative;
}

.input-container {
  width: 100%;
}

.input-wrapper :deep(input),
.input-wrapper :deep(.xpl-input) {
  width: 100%;
}

.input-wrapper :deep(input),
.input-wrapper :deep(.xpl-input-wrapper) {
  height: 44px;
}

.input-description,
.selected-tag {
  margin-top: 0.25rem;
  font-size: 0.75rem;
  color: #8b9bac;
  line-height: 1rem;
}

.selected-tag {
  color: #4a5568;
}

.selected-tag strong {
  color: #2d3748;
}

.option-label {
  font-size: 14px;
  font-weight: 500;
  color: #606266;
}

.option-value {
  font-size: 12px;
  color: #909399;
}

.input-wrapper :deep(.xpl-dropdown-option) {
  padding: 0;
}

.input-wrapper :deep(.apollo-dropdown-option) {
  padding: 0.75rem;
}

.input-container {
  position: relative;
}

.input-wrapper :deep(.xpl-input-wrapper input) {
  padding-right: 2rem;
}

.input-container :deep(.xpl-button) {
  position: absolute;
  display: flex;
  top: 0;
  bottom: 0;
  align-items: center;
  justify-content: center;
  right: 8px;
  min-width: auto;
  height: 44px;
}

.xpl-input-label {
  margin-bottom: 0;
  padding-bottom: 0;
}

.white-bg-input :deep(.xpl-input-wrapper) {
  background-color: white !important;
}

.no-error-border :deep(.xpl-input-wrapper) {
  border: 1px solid #e1e2e8 !important;
}

.no-error-border :deep(.xpl-input-wrapper:focus-within) {
  border-color: #8b9bac !important;
}
</style>
