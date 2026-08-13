<template>
  <div
    class="apollo-filterable-select"
    ref="containerRef"
    v-click-away="handleClickOutside"
  >
    <label v-if="label" class="xpl-input-label">{{ label }}</label>

    <!-- Selected Tags (multi mode) -->
    <div
      v-if="mode === 'multi' && selectedItems.length > 0"
      class="selected-tags"
    >
      <span
        v-for="(item, index) in selectedItems"
        :key="getUniqueKey(item, index)"
        class="selected-tag"
      >
        {{ getItemLabel(item) }}
        <span
          class="tag-remove"
          @click.stop="removeItem(item)"
          role="button"
          aria-label="Remove"
        >
          <ApolloIcon icon="xmark" :size="12" />
        </span>
      </span>
    </div>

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
          :model-value="inputDisplayValue"
          :placeholder="computedPlaceholder"
          :disabled="disabled"
          @input="handleInput"
          @keydown="handleKeydown"
          @focus="handleFocus"
          :readonly="!isOpen"
          :id="id"
        />
      </div>
      <div class="select-arrow">
        <ApolloIcon :icon="isOpen ? 'chevron-up' : 'chevron-down'" />
      </div>
    </div>

    <ApolloDropdown
      v-if="hasBeenOpened"
      :is-open="isOpen"
      :close-on-select="true"
      :anchor-to-trigger="true"
      @isOpenChange="handleDropdownStateChange"
      :trigger-id="id"
    >
      <div class="dropdown-content" ref="dropdownContentRef">
        <!-- Create new option at the top -->
        <div
          v-if="creatable && searchQuery.trim()"
          class="create-option"
          @click="handleCreate"
        >
          <ApolloIcon icon="plus" :size="16" />
          <span>{{ createLabel }}: "{{ searchQuery.trim() }}"</span>
        </div>

        <div v-if="loading" class="dropdown-loading dropdown-loading--top">
          <BBLoader height="1rem" width="2rem" aria-label="Loading">
            Loading
          </BBLoader>
        </div>

        <template v-if="filteredChoices.length > 0">
          <div v-if="showMoreResultsHint" class="more-results-hint">
            <template v-if="remoteTotal != null">
              Showing {{ filteredChoicesCount }} of {{ remoteTotal }} results.
              Type more to narrow down.
            </template>
            <template v-else>
              Showing first {{ maxDisplayedResults }} of
              {{ filteredChoicesCount }} results. Type more to narrow down.
            </template>
          </div>
          <template v-for="(choice, choiceIndex) in filteredChoices">
            <!-- Grouped options -->
            <template v-if="choice.groupName">
              <div :key="choice.groupName" class="option-group">
                <div class="option-group-label">{{ choice.groupName }}</div>
                <ApolloDropdownOption
                  v-for="(option, optIndex) in choice.options"
                  :key="getUniqueKey(option, `${choiceIndex}-${optIndex}`)"
                  :onClick="() => selectItem(option)"
                >
                  <span class="option-content">
                    <span
                      v-if="mode === 'multi'"
                      class="option-checkbox"
                      :class="{ checked: isSelected(option) }"
                    >
                      <ApolloIcon
                        v-if="isSelected(option)"
                        icon="check-2"
                        size="12"
                      />
                    </span>
                    <span>{{ option.label }}</span>
                  </span>
                </ApolloDropdownOption>
              </div>
            </template>
            <!-- Flat options -->
            <ApolloDropdownOption
              v-else
              :key="getUniqueKey(choice, choiceIndex)"
              :onClick="() => selectItem(choice)"
            >
              <span class="option-content">
                <span
                  v-if="mode === 'multi'"
                  class="option-checkbox"
                  :class="{ checked: isSelected(choice) }"
                >
                  <ApolloIcon
                    v-if="isSelected(choice)"
                    icon="check-2"
                    size="12"
                  />
                </span>
                <span>{{ choice.label }}</span>
              </span>
            </ApolloDropdownOption>
          </template>
        </template>
        <div
          v-else-if="!loading && filteredChoices.length === 0"
          class="empty-option"
        >
          {{ emptyMessage }}
        </div>
      </div>
    </ApolloDropdown>

    <div v-if="description" class="input-description">{{ description }}</div>
  </div>
</template>

<script>
import { isEqual } from 'lodash';
import ApolloInput from '@/components/lib/ApolloInput.vue';
import ApolloDropdown from '@/components/lib/ApolloDropdown.vue';
import ApolloDropdownOption from '@/components/lib/ApolloDropdownOption.vue';
import ApolloIcon from '@/components/lib/ApolloIcon.vue';
import EventBus from '@/event-bus';

export default {
  name: 'ApolloFilterableSelect',
  components: {
    ApolloInput,
    ApolloDropdown,
    ApolloDropdownOption,
    ApolloIcon,
  },
  props: {
    /** Vue 3 v-model */
    modelValue: {
      type: [String, Number, Boolean, Object, Array],
      default: undefined,
    },
    choices: {
      type: Array,
      required: true,
      validator(items) {
        function isSimpleOption(obj) {
          return (
            typeof obj.label === 'string' &&
            ['string', 'boolean', 'number', 'object'].includes(typeof obj.value)
          );
        }

        function isGroup(obj) {
          return (
            typeof obj.groupName === 'string' &&
            Array.isArray(obj.options) &&
            obj.options.every((opt) => isSimpleOption(opt))
          );
        }

        return items.every((item) => isSimpleOption(item) || isGroup(item));
      },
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
      default: 'Select...',
    },
    valueKey: {
      type: String,
      default: 'id',
    },
    mode: {
      type: String,
      default: 'single',
      validator: (value) => ['single', 'multi'].includes(value),
    },
    disabled: {
      type: Boolean,
      default: false,
    },
    clearable: {
      type: Boolean,
      default: false,
    },
    creatable: {
      type: Boolean,
      default: false,
    },
    createLabel: {
      type: String,
      default: 'Create',
    },
    searchThreshold: {
      type: Number,
      default: null,
    },
    /** When true, do not filter choices locally; emit('search', query) for server-side fetch */
    remoteSearch: {
      type: Boolean,
      default: false,
    },
    /** Debounce delay in ms for remote search emit */
    remoteSearchDebounceMs: {
      type: Number,
      default: 300,
    },
    /**
     * When set with remoteSearch, total count from server (e.g. meta.total).
     * Shows "Showing X of Y results. Type more to narrow down." instead of scroll-to-load.
     */
    remoteTotal: {
      type: Number,
      default: null,
    },
    /** When true, show loading indicator inside dropdown (does not disable input) */
    loading: {
      type: Boolean,
      default: false,
    },
    maxDisplayedResults: {
      type: Number,
      default: 100,
    },
    id: {
      type: String,
      default: () => Math.random().toString(36).substring(2, 11),
    },
  },
  emits: [
    'update:modelValue',
    'input',
    'change',
    'visible-change',
    'create',
    'search',
  ],
  data() {
    return {
      isOpen: false,
      searchQuery: '',
      hasBeenOpened: false,
      remoteSearchTimer: null,
    };
  },
  mounted() {
    EventBus.$on(
      'apollo-filterable-select-opened',
      this.handleOtherDropdownOpened
    );
  },
  beforeUnmount() {
    if (this.remoteSearchTimer) {
      clearTimeout(this.remoteSearchTimer);
      this.remoteSearchTimer = null;
    }
    EventBus.$off(
      'apollo-filterable-select-opened',
      this.handleOtherDropdownOpened
    );
  },
  computed: {
    hasDuplicateChoiceKeys() {
      const keys = new Set();
      for (const choice of this.choices) {
        const options = choice.groupName ? choice.options || [] : [choice];
        const getValue = choice.groupName ? (opt) => opt.value : (c) => c.value;
        for (const option of options) {
          const val = getValue(option);
          const key =
            val &&
            typeof val === 'object' &&
            this.valueKey &&
            val[this.valueKey] !== undefined
              ? val[this.valueKey]
              : val;
          if (keys.has(key)) return true;
          keys.add(key);
        }
      }
      return false;
    },
    choicesLookupMap() {
      const map = new Map();
      for (const choice of this.choices) {
        const options = choice.groupName ? choice.options || [] : [choice];
        const getValue = choice.groupName ? (opt) => opt.value : (c) => c.value;
        for (const option of options) {
          const key = this.extractKey(getValue(option));
          const existing = map.get(key);
          if (existing === undefined) {
            map.set(key, option);
          } else if (Array.isArray(existing)) {
            existing.push(option);
          } else {
            map.set(key, [existing, option]);
          }
        }
      }
      return map;
    },
    selectedItems() {
      if (this.mode === 'multi') {
        if (!Array.isArray(this.modelValue)) {
          return this.modelValue ? [this.modelValue] : [];
        }
        return this.modelValue
          .map((val) => this.resolveChoiceForValue(val))
          .filter(Boolean);
      }
      return [];
    },
    singleSelectedItem() {
      if (this.mode === 'single' && this.modelValue != null) {
        return this.resolveChoiceForValue(this.modelValue);
      }
      return null;
    },
    inputDisplayValue() {
      if (this.mode === 'multi' || this.isOpen) {
        return this.searchQuery;
      }
      return this.singleSelectedItem?.label || '';
    },
    computedPlaceholder() {
      if (this.mode === 'multi' && this.selectedItems.length > 0) {
        return 'Search to add more...';
      }
      // Never show "Loading..." as placeholder – keep actual placeholder so spinner is the loading cue
      const p = this.placeholder || '';
      if (this.loading && /^loading\.?\.?\.?$/i.test(p.trim())) {
        return 'Select...';
      }
      return this.placeholder;
    },
    requiresSearchQuery() {
      const threshold =
        this.searchThreshold !== null
          ? this.searchThreshold
          : this.maxDisplayedResults;
      if (threshold <= 0) return false;

      // Early exit optimization: stop counting once threshold is exceeded
      let count = 0;
      for (const choice of this.choices) {
        count += choice.groupName ? choice.options?.length || 0 : 1;
        if (count > threshold) {
          return true;
        }
      }
      return false;
    },
    filteredChoicesAll() {
      if (this.remoteSearch) {
        return this.choices;
      }
      // For large datasets, require a search query to show results
      if (this.requiresSearchQuery && !this.searchQuery) {
        return [];
      }

      if (!this.searchQuery) {
        return this.choices;
      }

      const query = this.searchQuery.toLowerCase();

      return this.choices
        .map((choice) => {
          if (choice.groupName) {
            const filteredOptions = choice.options.filter((option) =>
              option.label.toLowerCase().includes(query)
            );
            if (filteredOptions.length === 0) {
              return null;
            }
            return {
              ...choice,
              options: filteredOptions,
            };
          }
          return choice.label.toLowerCase().includes(query) ? choice : null;
        })
        .filter(Boolean);
    },
    filteredChoicesCount() {
      return this.filteredChoicesAll.reduce((count, choice) => {
        return count + (choice.groupName ? choice.options.length : 1);
      }, 0);
    },
    hasMoreResults() {
      return this.filteredChoicesCount > this.maxDisplayedResults;
    },
    /** Show hint when there are more results (local limit or remote total) */
    showMoreResultsHint() {
      if (this.remoteSearch && this.remoteTotal != null) {
        return this.filteredChoicesCount < this.remoteTotal;
      }
      return this.hasMoreResults;
    },
    filteredChoices() {
      if (!this.hasMoreResults) {
        return this.filteredChoicesAll;
      }

      // Limit displayed options to prevent UI lag
      let count = 0;
      const limited = [];

      for (const choice of this.filteredChoicesAll) {
        if (count >= this.maxDisplayedResults) break;

        if (choice.groupName) {
          const remainingSlots = this.maxDisplayedResults - count;
          const limitedOptions = choice.options.slice(0, remainingSlots);
          if (limitedOptions.length > 0) {
            limited.push({ ...choice, options: limitedOptions });
            count += limitedOptions.length;
          }
        } else {
          limited.push(choice);
          count += 1;
        }
      }

      return limited;
    },
    emptyMessage() {
      if (this.requiresSearchQuery && !this.searchQuery) {
        return 'Type to search...';
      }
      if (this.searchQuery) {
        return 'No results found';
      }
      return 'No options available';
    },
  },
  methods: {
    extractKey(val) {
      if (val == null || typeof val !== 'object') return val;
      if (this.hasDuplicateChoiceKeys) return JSON.stringify(val);
      if (this.valueKey && val[this.valueKey] !== undefined) {
        return val[this.valueKey];
      }
      return JSON.stringify(val);
    },
    getItemKey(item) {
      if (item && typeof item === 'object') {
        return item.value !== undefined
          ? this.extractKey(item.value)
          : item[this.valueKey];
      }
      return item;
    },
    getUniqueKey(item, index) {
      return `${this.getItemKey(item)}-${index}`;
    },
    valuesEqual(a, b) {
      if (a == null && b == null) return true;
      if (a == null || b == null) return false;
      if (typeof a === 'object' || typeof b === 'object') {
        return isEqual(a, b);
      }
      return a === b;
    },
    valueMatches(a, b) {
      if (this.hasDuplicateChoiceKeys) {
        if (this.valuesEqual(a, b)) return true;
        // Allow minimal-shape value (fewer keys) to match full option value when valueKey
        // and all overlapping properties match, so removeItem/isSelected work and only
        // one checkbox shows checked when non-valueKey props (e.g. name) disambiguate
        if (
          this.valueKey &&
          a != null &&
          typeof a === 'object' &&
          b != null &&
          typeof b === 'object' &&
          a[this.valueKey] !== undefined &&
          b[this.valueKey] !== undefined &&
          a[this.valueKey] === b[this.valueKey] &&
          Object.keys(a).length < Object.keys(b).length
        ) {
          const allOverlappingMatch = Object.keys(a).every((k) =>
            isEqual(a[k], b[k])
          );
          if (allOverlappingMatch) return true;
        }
        return false;
      }
      return this.extractKey(a) === this.extractKey(b);
    },
    getItemLabel(item) {
      return item && typeof item === 'object' ? item.label || '' : String(item);
    },
    // Template rules may include placeholder selections (id + name) that are not in
    // the current account's options. Show them as removable tags only.
    resolveChoiceForValue(val) {
      const found = this.findChoiceByValue(val);
      if (found) return found;
      if (
        val &&
        typeof val === 'object' &&
        val.name != null &&
        (!this.valueKey || val[this.valueKey] !== undefined)
      ) {
        return { label: String(val.name), value: val };
      }
      return null;
    },
    findChoiceByValue(val) {
      const key = this.extractKey(val);
      let entry = this.choicesLookupMap.get(key);
      if (
        entry == null &&
        this.valueKey &&
        val &&
        typeof val === 'object' &&
        val[this.valueKey] !== undefined
      ) {
        const keyVal = val[this.valueKey];
        for (const [, opt] of this.choicesLookupMap) {
          const option = Array.isArray(opt) ? opt[0] : opt;
          const optVal = option?.value;
          if (optVal && optVal[this.valueKey] === keyVal) {
            entry = option;
            break;
          }
        }
      }
      if (entry == null) return null;
      if (Array.isArray(entry)) {
        const exact = entry.find((opt) => isEqual(opt.value, val));
        return exact != null ? exact : entry[0];
      }
      return entry;
    },
    isSelected(item) {
      const itemValue = item && typeof item === 'object' ? item.value : item;
      if (this.mode === 'multi') {
        return (
          Array.isArray(this.modelValue) &&
          this.modelValue.some((v) => this.valueMatches(v, itemValue))
        );
      }
      return (
        this.modelValue != null && this.valueMatches(this.modelValue, itemValue)
      );
    },
    handleInput(value) {
      this.searchQuery =
        typeof value === 'string' ? value : value?.target?.value || '';
      if (this.remoteSearch) {
        if (this.remoteSearchTimer) clearTimeout(this.remoteSearchTimer);
        this.remoteSearchTimer = setTimeout(() => {
          this.$emit('search', this.searchQuery);
          this.remoteSearchTimer = null;
        }, this.remoteSearchDebounceMs);
      }
    },
    handleWrapperClick() {
      if (!this.disabled) {
        this.isOpen ? this.closeDropdown() : this.openDropdown();
      }
    },
    handleInputMouseDown(event) {
      if (this.isOpen) event.preventDefault();
    },
    handleInputClick() {
      // Only handle opening - closing is done via click-away, escape, or selecting
      if (this.disabled) return;
      if (!this.isOpen) {
        this.openDropdown();
      }
    },
    handleFocus() {
      if (!this.disabled && !this.isOpen) {
        this.openDropdown();
      }
    },
    openDropdown() {
      if (this.disabled) return;

      // Notify other dropdowns to close
      EventBus.$emit('apollo-filterable-select-opened', this.id);

      this.isOpen = true;
      this.$emit('visible-change', true);

      this.$nextTick(() => {
        const input = this.$refs.inputRef?.$el?.querySelector('input');
        if (input) input.focus();
      });

      // Defer dropdown rendering to prevent UI blocking on large datasets
      if (!this.hasBeenOpened) {
        requestAnimationFrame(() => {
          this.hasBeenOpened = true;
        });
      }
    },
    handleOtherDropdownOpened(openedId) {
      // Close this dropdown if another one was opened
      if (this.isOpen && openedId !== this.id) {
        this.closeDropdown();
      }
    },
    handleKeydown(event) {
      if (event.key === 'Escape') {
        this.closeDropdown();
      } else if (event.key === 'Enter' && this.isOpen) {
        event.preventDefault();
        const firstFiltered = this.getFirstFilteredOption();
        if (firstFiltered) {
          this.selectItem(firstFiltered);
        }
      }
    },
    getFirstFilteredOption() {
      for (const choice of this.filteredChoices) {
        if (choice.groupName && choice.options.length > 0) {
          return choice.options[0];
        }
        if (!choice.groupName) {
          return choice;
        }
      }
      return null;
    },
    closeDropdown() {
      this.isOpen = false;
      this.$emit('visible-change', false);
      this.hasBeenOpened = false;
    },
    handleClickOutside() {
      if (this.isOpen) {
        this.closeDropdown();
      }
    },
    selectItem(item) {
      if (this.mode === 'multi') {
        const currentValues = Array.isArray(this.modelValue)
          ? [...this.modelValue]
          : [];
        const newValues = this.isSelected(item)
          ? currentValues.filter((v) => !this.valueMatches(v, item.value))
          : [...currentValues, item.value];
        this.$emit('update:modelValue', newValues);
        this.$emit('input', newValues);
        this.$emit('change', newValues);
        this.searchQuery = '';
      } else {
        this.$emit('update:modelValue', item.value);
        this.$emit('input', item.value);
        this.$emit('change', item.value);
        this.searchQuery = '';
        this.closeDropdown();
      }
    },
    removeItem(item) {
      if (this.mode !== 'multi') return;
      const itemValue = item && typeof item === 'object' ? item.value : item;
      const newValues = (
        Array.isArray(this.modelValue) ? this.modelValue : []
      ).filter((v) => !this.valueMatches(v, itemValue));
      this.$emit('update:modelValue', newValues);
      this.$emit('input', newValues);
      this.$emit('change', newValues);
    },
    handleDropdownStateChange(event) {
      const isOpenState = event.detail ?? event;
      if (!isOpenState && this.isOpen) this.closeDropdown();
    },
    handleCreate() {
      const value = this.searchQuery.trim();
      if (value) {
        this.$emit('create', value);
        this.searchQuery = '';
        this.closeDropdown();
      }
    },
  },
  watch: {
    hasDuplicateChoiceKeys: {
      handler(hasDuplicates) {
        if (hasDuplicates) {
          console.warn(
            '[ApolloFilterableSelect] Choices contain duplicate values for valueKey. Using object stringify for matching.'
          );
        }
      },
      immediate: true,
    },
  },
};
</script>

<style scoped lang="scss">
.apollo-filterable-select {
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

.selected-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  margin-bottom: 0.5rem;
}

.selected-tag {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem 0.5rem;
  background-color: var(--xpl-color-gray-100, #f3f4f6);
  border-radius: 0.25rem;
  font-size: 0.875rem;
  color: var(--xpl-color-gray-800, #1f2937);
  line-height: 1.25;

  .tag-remove {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    color: var(--xpl-color-gray-500, #6b7280);
    border-radius: 2px;
    padding: 2px;
    transition: all 0.15s ease;

    &:hover {
      color: var(--xpl-color-gray-700, #374151);
      background-color: var(--xpl-color-gray-200, #e5e7eb);
    }
  }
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
    cursor: inherit;
    input {
      padding-left: 0.75rem;
    }
  }

  .input-click-handler {
    width: 100%;
    flex: 1;
  }

  :deep(.xpl-input input) {
    cursor: inherit;
    /* Reserve space for .select-arrow (chevron) so text does not run under the icon */
    padding-right: 3rem;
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
  right: 0.75rem;
  top: 0;
  bottom: 0;
  width: 1.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  z-index: 1;
  color: var(--xpl-color-gray-600);
  flex-shrink: 0;
}

.dropdown-content {
  max-height: 300px;
  overflow-y: auto;
  overflow-x: hidden;
  padding: 4px 0;
  min-width: 0;
  box-sizing: border-box;
}

.option-group {
  &:not(:first-child) {
    margin-top: 0.5rem;
  }
}

.option-group-label {
  padding: 0.5rem 1rem 0.25rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--xpl-color-gray-500, #6b7280);
  text-transform: uppercase;
  letter-spacing: 0.025em;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.option-content {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  min-width: 0;

  > span:not(.option-checkbox) {
    min-width: 0;
    flex: 1;
    overflow-wrap: anywhere;
    word-break: break-word;
  }
}

.option-checkbox {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1rem;
  height: 1rem;
  border: 1px solid var(--xpl-color-gray-300, #d1d5db);
  border-radius: 0.25rem;
  background-color: white;
  flex-shrink: 0;
  transition: all 0.15s ease;

  &.checked {
    background-color: var(--xpl-color-action-primary-lm, #3b82f6);
    border-color: var(--xpl-color-action-primary-lm, #3b82f6);
    color: white;
  }
}

.empty-option {
  padding: 12px 16px;
  text-align: center;
  color: var(--xpl-color-gray-600);
  font-size: 0.875rem;
}

.dropdown-loading {
  padding: 12px 16px;
  display: flex;
  align-items: center;
  justify-content: center;

  &--top {
    border-bottom: 1px solid var(--xpl-color-gray-200, #e5e7eb);
    background: var(--xpl-color-gray-50, #f9fafb);
  }
}

.create-option {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 10px 16px;
  cursor: pointer;
  color: var(--xpl-color-action-primary-lm, #6923f4);
  font-size: 0.875rem;
  font-weight: 500;
  border-bottom: 1px solid var(--xpl-color-gray-200, #e5e7eb);
  transition: background-color 0.15s ease;
  min-width: 0;
  overflow-wrap: anywhere;
  word-break: break-word;

  &:hover {
    background-color: var(--xpl-color-gray-50, #f9fafb);
  }
}

.more-results-hint {
  padding: 8px 16px;
  text-align: center;
  color: var(--xpl-color-gray-500);
  font-size: 0.75rem;
  font-style: italic;
  border-bottom: 1px solid var(--xpl-color-gray-200, #e5e7eb);
  margin-bottom: 4px;
  overflow-wrap: anywhere;
  word-break: break-word;
}
</style>
