<template>
  <ApolloSlideOut
    :is-open="props.isChoicesSidebarShown"
    :show-footer="true"
    :backdrop="true"
    @isOpenChange="handleIsOpenChange"
  >
    <template #title>
      <slot name="title">{{ props.title }}</slot>
    </template>
    <template #search>
      <slot name="search">
        <XplSearch placeholder="Search" v-model="searchQuery" />
      </slot>
    </template>
    <template #content>
      <slot name="content">
        <div class="tags-container">
          <div class="tags-action-container">
            <ApolloCheckbox
              class="tags-select-all"
              v-model="isSelectAllChecked"
              @change="toggleSelectAll"
            >
              Select All
            </ApolloCheckbox>
            <span class="selected-tags-count">
              {{
                !selectedTags.length
                  ? 'None selected'
                  : selectedTags.length + ' Selected'
              }}
            </span>
            <button
              class="clear-selection-button"
              @click="clearSelection"
              :disabled="!selectedTags.length"
            >
              Clear
            </button>
          </div>
          <xpl-divider />
          <div class="tags-list-container">
            <ApolloCheckboxGroup
              :choices="newChoices"
              v-model="selectedTags"
              name="tagslist"
              class="tags-list"
            />
          </div>
        </div>
      </slot>
    </template>
    <template #primary>
      <slot name="primary">
        <ApolloButton
          variant="primary"
          :disabled="!selectedTags.length"
          @click="saveSelectedTags"
          >Save</ApolloButton
        >
      </slot>
    </template>
    <template #secondary>
      <slot name="secondary">
        <ApolloButton variant="secondary" @click="closeModal"
          >Cancel</ApolloButton
        >
      </slot>
    </template>
  </ApolloSlideOut>
</template>
<script setup>
import ApolloSlideOut from '@/components/lib/ApolloSlideOut.vue';
import XplSearch from '@/components/lib/XplSearch.vue';
import ApolloCheckboxGroup from '@/components/lib/ApolloCheckboxGroup.vue';
import { ref, computed, watch } from 'vue';
import ApolloCheckbox from '@/components/lib/ApolloCheckbox.vue';
const emit = defineEmits([
  'update:isChoicesSidebarShown',
  'update:modelValue',
  'input',
]);

const props = defineProps({
  isChoicesSidebarShown: {
    type: Boolean,
    default: false,
  },
  title: {
    type: String,
    required: true,
  },
  choices: {
    type: Array,
    required: true,
  },
  /** Vue 3 v-model; default undefined so legacy `value` is used when modelValue is not passed */
  modelValue: {
    type: Array,
    default: undefined,
  },
  /** Legacy / alternate binding alongside modelValue (e.g. Vue 2 :value) */
  value: {
    type: Array,
    default: undefined,
  },
});

const effectiveValue = computed(() => props.modelValue ?? props.value ?? []);

/** Emitted / parent-facing value (usually tag name); may repeat for distinct rows */
const emitValueForChoice = (choice) => choice.value ?? choice.label;

/**
 * Stable unique id for each checkbox row (Vue keys + v-model); duplicate labels OK.
 */
const stableRowValue = (choice, index) => {
  if (choice.id != null) return `id:${choice.id}`;
  if (choice.uuid != null) return `uuid:${choice.uuid}`;
  return `i:${index}:${emitValueForChoice(choice)}`;
};

/**
 * Map parent model (emit values, possibly with duplicates) to internal row ids
 * using sorted row order (same order as the checkbox list).
 */
const mapEmitValuesToRowValues = (emitValues, rows) => {
  if (!emitValues?.length) return [];
  const usage = new Map();
  const out = [];
  for (const ev of emitValues) {
    const matches = rows.filter((r) => r.emitValue === ev);
    const nextIdx = usage.get(ev) ?? 0;
    usage.set(ev, nextIdx + 1);
    if (matches[nextIdx]) out.push(matches[nextIdx].value);
  }
  return out;
};

const allRows = computed(() =>
  props.choices
    .map((choice, index) => {
      const emitValue = emitValueForChoice(choice);
      return {
        label: choice.label,
        value: stableRowValue(choice, index),
        emitValue,
      };
    })
    .sort((a, b) => a.label.toLowerCase().localeCompare(b.label.toLowerCase()))
);

const isSelectAllChecked = ref(false);
const searchQuery = ref('');
const selectedTags = ref(
  mapEmitValuesToRowValues(effectiveValue.value || [], allRows.value)
);

const syncSelectionFromModel = () => {
  selectedTags.value = mapEmitValuesToRowValues(
    effectiveValue.value || [],
    allRows.value
  );
  isSelectAllChecked.value =
    allRows.value.length > 0 &&
    selectedTags.value.length === allRows.value.length;
};

// Reset selectedTags when slideout opens to sync with current prop value
watch(
  () => props.isChoicesSidebarShown,
  (isOpen) => {
    if (isOpen) {
      syncSelectionFromModel();
      searchQuery.value = '';
    }
  }
);

watch(
  () => selectedTags.value,
  () => {
    isSelectAllChecked.value =
      allRows.value.length > 0 &&
      selectedTags.value.length === allRows.value.length;
  }
);

watch(
  () => [props.choices, effectiveValue.value],
  () => {
    if (props.isChoicesSidebarShown) {
      syncSelectionFromModel();
    }
  },
  { deep: true }
);

const newChoices = computed(() => {
  if (searchQuery.value) {
    return allRows.value.filter((choice) => {
      return choice.label
        .trim()
        .toLowerCase()
        .includes(searchQuery.value.trim().toLowerCase());
    });
  }
  return allRows.value;
});

const toggleSelectAll = () => {
  if (!isSelectAllChecked.value) {
    selectedTags.value = newChoices.value.map((choice) => choice.value);
  } else {
    selectedTags.value = [];
  }
};

const clearSelection = () => {
  selectedTags.value = [];
  isSelectAllChecked.value = false;
};

const closeModal = () => {
  emit('update:isChoicesSidebarShown', false);
};

const saveSelectedTags = () => {
  const emitted = selectedTags.value.map((internal) => {
    const row = allRows.value.find((r) => r.value === internal);
    return row ? row.emitValue : internal;
  });
  emit('update:modelValue', emitted);
};

const handleIsOpenChange = (e) => {
  if (!e) {
    emit('update:isChoicesSidebarShown', false);
  }
};
</script>
<style scoped>
.tags-container {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.slideoutContainer {
  position: absolute;
}

.clear-selection-button {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  padding: 0;
  margin: 0;
  border: none;
  background: none;
  color: #6a6d7d;
  cursor: pointer;
  font-size: 0.875rem;
  line-height: 1.25rem;
  text-decoration: underline;
  text-underline-offset: 2px;
  text-decoration-thickness: 1px;
  text-decoration-color: var(--xpl-color-text-subdued);
  text-decoration-style: solid;
  transition: color 0.2s ease;
}
.clear-selection-button:hover {
  color: var(--xpl-color-purple-700);
}
.clear-selection-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  pointer-events: none;
}
.tags-list ::v-deep .xpl-label {
  margin-bottom: 0;
  padding-bottom: 0;
}
</style>

<!-- Unscoped: slot content is teleported via ApolloSlideOut -->
<style>
.tags-container .tags-action-container {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-height: 1.25rem;
  position: relative;
}

.tags-container xpl-checkbox.tags-select-all {
  flex-shrink: 0;
}

.tags-container .selected-tags-count {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  color: #6a6d7d;
  font-size: 0.875rem;
  line-height: 1.25rem;
  pointer-events: none;
}

.tags-container .clear-selection-button {
  flex-shrink: 0;
  margin-left: auto;
}

.tags-action-container xpl-checkbox.tags-select-all {
  display: inline-flex !important;
  align-items: center !important;
  margin: 0 !important;
}

.tags-action-container xpl-checkbox.tags-select-all input.xpl-checkbox {
  position: relative;
  top: 0;
  margin: 0;
}

.tags-action-container xpl-checkbox.tags-select-all label.xpl-label {
  display: inline-flex !important;
  align-items: center;
  width: auto !important;
  margin: 0;
  padding-bottom: 0 !important;
  font-size: 0.875rem;
  line-height: 1.25rem;
}
</style>
