<template>
  <div
    class="apollo-select-remote"
    ref="containerRef"
    v-click-away="handleClickOutside"
  >
    <label v-if="label" class="xpl-input-label">{{ label }}</label>
    <div
      class="select-input-wrapper"
      :class="{ 'is-open': isOpen, 'is-disabled': disabled }"
      @click="handleWrapperClick"
    >
      <div
        class="input-click-handler"
        @click.stop="handleInputClick"
        @mousedown.stop="handleInputMouseDown"
      >
        <ApolloInput
          ref="inputRef"
          type="text"
          :model-value="isOpen ? searchQuery : displayValue"
          :placeholder="placeholder"
          :disabled="disabled"
          @input="handleInput"
          @keydown="handleKeydown"
          @focus="handleFocus"
          :readonly="!isOpen"
        />
      </div>
      <div class="select-arrow">
        <ApolloIcon :icon="isOpen ? 'chevron-up' : 'chevron-down'" />
      </div>
    </div>
    <ApolloDropdown
      :is-open="isOpen"
      :close-on-select="false"
      v-if="isOpen"
      @isOpenChange="handleDropdownStateChange"
    >
      <div
        class="dropdown-content"
        ref="dropdownContentRef"
        @scroll="handleScroll"
      >
        <ApolloDropdownOption
          v-for="item in options"
          :key="getItemKey(item)"
          :onClick="() => selectItem(item)"
          :class="{ 'is-selected': isSelected(item) }"
        >
          <slot name="option" :item="item">
            <span>{{ getItemLabel(item) }}</span>
          </slot>
        </ApolloDropdownOption>
        <div v-if="showLoadingOption && loading" class="loading-option">
          <span class="loading-text">{{ loadingText }}</span>
        </div>
        <div
          v-if="!loading && options.length === 0 && searchQuery"
          class="empty-option"
        >
          No results found
        </div>
      </div>
    </ApolloDropdown>
    <div v-if="description" class="input-description">{{ description }}</div>
  </div>
</template>

<script>
import ApolloInput from '@/components/lib/ApolloInput.vue';
import ApolloDropdown from '@/components/lib/ApolloDropdown.vue';
import ApolloDropdownOption from '@/components/lib/ApolloDropdownOption.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';
export default {
  name: 'ApolloSelectRemote',
  components: {
    ApolloInput,
    ApolloDropdown,
    ApolloDropdownOption,
    ApolloIcon,
  },
  props: {
    /** Vue 3 v-model */
    modelValue: {
      type: [String, Number, Object, Array],
      default: undefined,
    },
    options: {
      type: Array,
      default: () => [],
    },
    label: {
      type: String,
      default: '',
    },
    description: {
      type: String,
      default: '',
    },
    placeholder: {
      type: String,
      default: 'Select',
    },
    valueKey: {
      type: String,
      default: 'id',
    },
    labelKey: {
      type: String,
      default: 'name',
    },
    disabled: {
      type: Boolean,
      default: false,
    },
    loading: {
      type: Boolean,
      default: false,
    },
    remoteMethod: {
      type: Function,
      default: null,
    },
    showLoadingOption: {
      type: Boolean,
      default: false,
    },
    loadingText: {
      type: String,
      default: 'Loading...',
    },
  },
  emits: [
    'update:modelValue',
    'input',
    'change',
    'visible-change',
    'scroll-to-bottom',
  ],
  data() {
    return {
      isOpen: false,
      searchQuery: '',
      searchDebounceTimer: null,
      preventReopen: false,
    };
  },
  computed: {
    displayValue() {
      if (!this.modelValue) return '';

      if (typeof this.modelValue === 'object' && this.modelValue !== null) {
        const label = this.getItemLabel(this.modelValue);
        if (label) return label;
      }

      const item = this.options.find(
        (opt) => this.getItemKey(opt) === this.modelValue
      );

      if (item) {
        return this.getItemLabel(item);
      }

      if (typeof this.modelValue === 'object' && this.modelValue !== null) {
        return (
          this.modelValue[this.labelKey] ||
          this.modelValue.name ||
          this.modelValue.label ||
          ''
        );
      }

      return String(this.modelValue);
    },
  },
  methods: {
    getItemKey(item) {
      if (typeof item === 'object' && item !== null) {
        return item[this.valueKey] || item.id;
      }
      return item;
    },
    getItemLabel(item) {
      if (typeof item === 'object' && item !== null) {
        return item[this.labelKey] || item.name || item.label || '';
      }
      return item;
    },
    isSelected(item) {
      if (!this.modelValue) return false;
      if (typeof this.modelValue === 'object' && this.modelValue !== null) {
        return this.getItemKey(this.modelValue) === this.getItemKey(item);
      }
      return this.modelValue === this.getItemKey(item);
    },
    handleInput(value) {
      // ApolloInput emits the value directly, not an event object
      // Handle both cases: direct value (string) or event object (for compatibility)
      const query =
        typeof value === 'string'
          ? value
          : value && value.target
            ? value.target.value
            : '';
      this.searchQuery = query;

      if (this.searchDebounceTimer) {
        clearTimeout(this.searchDebounceTimer);
      }

      this.searchDebounceTimer = setTimeout(() => {
        if (this.remoteMethod) {
          this.remoteMethod(query);
        }
      }, 300);
    },
    handleWrapperClick() {
      if (this.disabled) return;

      // Toggle dropdown (input clicks are handled separately with @click.stop)
      if (this.isOpen) {
        this.closeDropdown();
      } else {
        this.openDropdown();
      }
    },
    handleInputMouseDown(event) {
      // Prevent focus when clicking to close
      if (this.isOpen) {
        event.preventDefault();
      }
    },
    handleInputClick() {
      if (this.disabled) return;

      // If dropdown is open, close it when clicking the input
      if (this.isOpen) {
        this.preventReopen = true;
        this.closeDropdown();
        // Clear the flag after a short delay to allow normal behavior to resume
        setTimeout(() => {
          this.preventReopen = false;
        }, 300);
      } else {
        this.openDropdown();
      }
    },
    handleFocus() {
      if (this.disabled) return;
      if (this.preventReopen) return;
      if (!this.isOpen) {
        this.openDropdown();
      }
    },
    openDropdown() {
      if (this.disabled) return;
      if (this.preventReopen) return;

      this.isOpen = true;
      this.$emit('visible-change', true);

      if (!this.searchQuery) {
        this.searchQuery = '';
      }

      this.$nextTick(() => {
        if (this.inputRef && this.inputRef.$el) {
          const input = this.inputRef.$el.querySelector('input');
          if (input) {
            input.focus();
            if (this.displayValue && !this.searchQuery) {
              input.select();
            }
          }
        }
      });

      if (this.options.length === 0 && !this.searchQuery && this.remoteMethod) {
        this.remoteMethod('');
      }
    },
    handleKeydown(event) {
      if (event.key === 'Escape') {
        this.closeDropdown();
      } else if (event.key === 'Enter' && this.isOpen) {
        event.preventDefault();
        if (this.options.length > 0) {
          this.selectItem(this.options[0]);
        }
      }
    },
    closeDropdown() {
      if (this.searchDebounceTimer) {
        clearTimeout(this.searchDebounceTimer);
        this.searchDebounceTimer = null;
      }

      const hadSearchQuery = Boolean(this.searchQuery);

      this.isOpen = false;
      this.searchQuery = '';
      this.$emit('visible-change', false);

      if (hadSearchQuery && this.remoteMethod) {
        this.remoteMethod('');
      }
    },
    handleClickOutside() {
      if (this.isOpen) {
        this.closeDropdown();
      }
    },
    selectItem(item) {
      this.$emit('update:modelValue', item);
      this.$emit('input', item);
      this.$emit('change', item);
      this.closeDropdown();
    },
    handleScroll(event) {
      const { scrollTop, scrollHeight, clientHeight } = event.target;
      const threshold = 50;

      if (scrollHeight - scrollTop - clientHeight < threshold) {
        this.$emit('scroll-to-bottom');
      }
    },
    handleDropdownStateChange(event) {
      const isOpen = event.detail !== undefined ? event.detail : event;
      if (!isOpen && this.isOpen) {
        this.closeDropdown();
      }
    },
  },
  beforeUnmount() {
    if (this.searchDebounceTimer) {
      clearTimeout(this.searchDebounceTimer);
    }
  },
};
</script>

<style scoped lang="scss">
.apollo-select-remote {
  width: 100%;
  position: relative;
}

.xpl-input-label {
  display: block;
  margin-bottom: 0.5rem;
  font-size: 0.875rem;
  font-weight: 700;
  color: var(--xpl-color-gray-800);
}

.input-description {
  margin-top: 0.5rem;
  font-size: 0.75rem;
  color: var(--xpl-color-gray-600);
}

.select-input-wrapper {
  position: relative;
  width: 100%;
  cursor: pointer;

  &.is-open {
    :deep(.xpl-input-wrapper) {
      border-color: #8b9bac;
    }
  }

  &.is-disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  :deep(.xpl-input) {
    width: 100%;
    cursor: pointer;
    input {
      padding-left: 0.75rem;
    }
  }

  .input-click-handler {
    width: 100%;
    flex: 1;
  }

  :deep(.xpl-input input) {
    cursor: pointer;
    padding-right: 2.5rem;
    background-color: white;
    color: var(--xpl-color-gray-1100);
  }

  :deep(.xpl-input input::placeholder) {
    color: var(--xpl-color-gray-600);
    opacity: 0.6;
  }

  :deep(.xpl-input-wrapper) {
    position: relative;
    padding: 0;
  }
}

.select-arrow {
  position: absolute;
  right: 12px;
  top: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  color: var(--xpl-color-gray-600);
  z-index: 1;
}

.dropdown-content {
  max-height: 300px;
  overflow-y: auto;
  padding: 4px 0;
}

.loading-option,
.empty-option {
  padding: 12px 16px;
  text-align: center;
  color: var(--xpl-color-gray-600);
  font-size: 0.875rem;
}

:deep(xpl-dropdown-option.is-selected .apollo-dropdown-option),
:deep(.is-selected .apollo-dropdown-option) {
  color: var(--xpl-color-action-primary-lm);
  font-weight: 500;

  span {
    color: var(--xpl-color-action-primary-lm);
    font-weight: 500;
  }
}
</style>
