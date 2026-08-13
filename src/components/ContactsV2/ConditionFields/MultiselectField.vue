<template>
  <div class="multiselect-field-container">
    <ApolloSelect
      class="has-options-select"
      :choices="inclusiveHasOptions"
      @change="handleHasDropDownChange"
      :model-value="getHasDropdownValue"
      v-if="shouldShowHasDropDown"
      style="min-width: 190px"
    />
    <ApolloSelect
      class="inclusion-options-select"
      :choices="inclusionOptions"
      @change="handleInclusionChange"
      :model-value="getInclusionValue"
      style="min-width: 190px"
    />
    <div
      class="multiselect-field"
      :class="{
        hide: model?.selected_option === 'any',
      }"
    >
      <ApolloSelect
        v-if="!hasNoOptions"
        mode="multi"
        :choices="choices"
        v-model="selectedOptions"
        placeholder="Select item(s)"
        :disabled="isLoadingOptions"
        :loading="isLoadingOptions"
        @triggerDropdown="shouldShowChoicesSlideOut"
        selectIcon="chevron-right"
        style="min-width: 190px"
      />
      <span
        v-else
        class="no-options-available"
        data-testid="no-options-available"
      >
        No options available
      </span>
      <BBLoader
        v-if="isLoadingOptions"
        class="options-loader"
        height="1rem"
        width="1rem"
      />
    </div>
    <TagsSlieout
      v-if="choices.length > 0"
      :isChoicesSidebarShown="isChoicesSidebarShown"
      @update:isChoicesSidebarShown="isChoicesSidebarShown = $event"
      :choices="choices"
      v-model="selectedOptions"
      :title="props.schema.name"
    />
  </div>
</template>

<script setup>
import { fetchMultiselectOptions } from '@/api/uia-segments.api';
import ApolloSelect from '@/components/lib/ApolloSelect.vue';
import { computed, onBeforeMount, onBeforeUnmount, ref, watch } from 'vue';
import TagsSlieout from './TagsSlieout.vue';
import { isEqual } from 'lodash';
const props = defineProps({
  modelValue: { type: Object, default: () => ({}) },
  schema: {
    type: Object,
    required: true,
  },
  templateUuid: {
    type: String,
    required: true,
  },
});

const emit = defineEmits(['input', 'update:modelValue']);

const model = computed(() => props.modelValue ?? {});
const isChoicesSidebarShown = ref(false);

// Initialize dropdown values based on current selected_option
const initializeDropdownValues = () => {
  const option = model.value.selected_option;

  const showHasDropdown =
    props.schema &&
    Array.isArray(props.schema.show) &&
    !props.schema.show.every((value) => ['include', 'exclude'].includes(value));

  if (!showHasDropdown) {
    return {
      hasValue: 'has',
      inclusionValue:
        option === 'any' || option === 'include' || option === 'exclude'
          ? option
          : 'include',
    };
  }

  let hasValue = 'has';
  let inclusionValue = 'include';

  switch (option) {
    case 'include':
      hasValue = 'has';
      inclusionValue = 'include';
      break;
    case 'exclude_except':
      hasValue = 'has';
      inclusionValue = 'exclude';
      break;
    case 'exclude':
      hasValue = 'does_not';
      inclusionValue = 'include';
      break;
    case 'include_only':
      hasValue = 'does_not';
      inclusionValue = 'exclude';
      break;
    case 'any':
      inclusionValue = 'any';
      break;
  }

  return { hasValue, inclusionValue };
};

const initialValues = initializeDropdownValues();
const hasDropDownValue = ref(initialValues.hasValue);
const inclusionDropDownValue = ref(initialValues.inclusionValue);

watch([() => model.value.selected_option, () => props.schema.show], () => {
  const { hasValue, inclusionValue } = initializeDropdownValues();
  hasDropDownValue.value = hasValue;
  inclusionDropDownValue.value = inclusionValue;
});

const inclusionOptions = computed(() => {
  const options = [
    { label: 'any', value: 'any' },
    { label: 'any of the following', value: 'include' },
    { label: 'any except the following', value: 'exclude' },
  ];
  // if schema.show is provided, use that to filter options
  if (props.schema.show) {
    return options.filter((option) => props.schema.show.includes(option.value));
  }
  // else show all options
  return options;
});

const inclusiveHasOptions = [
  { label: 'has', value: 'has' },
  { label: 'does not have', value: 'does_not' },
];

const OPTIONS_FETCH_TIMEOUT_MS = 15000;

/** Coerce bridge/vendor payloads into a flat list of options with a usable name. */
const normalizeMultiselectOptions = (raw) => {
  let list;
  if (Array.isArray(raw)) {
    list = raw;
  } else if (raw && typeof raw === 'object') {
    if (Array.isArray(raw.data)) list = raw.data;
    else if (Array.isArray(raw.options)) list = raw.options;
    else if (Array.isArray(raw.results)) list = raw.results;
    else {
      const values = Object.values(raw);
      list = values.every(
        (value) =>
          value &&
          typeof value === 'object' &&
          ('name' in value || 'label' in value || 'id' in value)
      )
        ? values
        : [];
    }
  } else {
    list = [];
  }

  // Some vendors wrap the list once: [[{ name, id }, ...]]
  if (list.length === 1 && Array.isArray(list[0])) {
    list = list[0];
  }

  return list
    .map((option) => {
      if (option == null || typeof option !== 'object') return null;
      const name = option.name ?? option.label;
      if (typeof name !== 'string' || !name.trim()) return null;
      return { ...option, name: name.trim() };
    })
    .filter(Boolean);
};

const availableOptions = ref([]);
// Start true so the first paint never flashes an interactive empty select.
const isLoadingOptions = ref(true);
/** True after the options request finishes (success, failure, or timeout). */
const optionsFetchSettled = ref(false);
// Key selections on `id` (unique) instead of `name` (which may not be unique).
const choices = computed(() =>
  availableOptions.value
    .map((option) => ({
      label: option.name,
      value: String(option.id),
    }))
    .sort((a, b) => a.label.toLowerCase().localeCompare(b.label.toLowerCase()))
);
// Match UIA filterable-select: once loading is done, an empty choice list
// means there is nothing to pick — including failed fetches that leave no data
// (vendors may surface "no items" as a bridge error). Persisted selected_value
// is intentionally not cleared on failure so transient errors cannot wipe it.
const hasNoOptions = computed(
  () =>
    optionsFetchSettled.value &&
    !isLoadingOptions.value &&
    choices.value.length === 0
);
const shouldShowHasDropDown = computed(() => {
  if (!props.schema || !Array.isArray(props.schema.show)) return false;

  const allowed = ['include', 'exclude'];
  return !props.schema.show.every((value) => allowed.includes(value));
});
const selectedOptions = computed({
  get() {
    const selected = model.value.selected_value || props.schema.default?.value;
    if (!selected) return [];
    return selected.map((option) => String(option.id));
  },
  set(values) {
    const result = availableOptions.value
      .filter((option) => values.includes(String(option.id)))
      .sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
    setValue({ selected_value: result });
    isChoicesSidebarShown.value = false;
  },
});
const computeSelectedOption = (hasValue, inclusionValue) => {
  if (inclusionValue === 'any') {
    return 'any';
  }

  if (hasValue === 'has' && inclusionValue === 'include') {
    return 'include';
  } else if (hasValue === 'has' && inclusionValue === 'exclude') {
    return 'exclude_except';
  } else if (hasValue === 'does_not' && inclusionValue === 'include') {
    return 'exclude';
  } else if (hasValue === 'does_not' && inclusionValue === 'exclude') {
    return 'include_only';
  }

  return 'include';
};

const handleHasDropDownChange = (newValue) => {
  hasDropDownValue.value = newValue;
  const newSelectedOption = computeSelectedOption(
    newValue,
    inclusionDropDownValue.value
  );
  setValue({
    selected_option: newSelectedOption,
    selected_value: model.value.selected_value,
  });
};

const handleInclusionChange = (newValue) => {
  inclusionDropDownValue.value = newValue;
  const newSelectedOption = shouldShowHasDropDown.value
    ? computeSelectedOption(hasDropDownValue.value, newValue)
    : newValue;
  setValue({
    selected_option: newSelectedOption,
    selected_value: newValue === 'any' ? [] : model.value.selected_value,
  });
};

const getInclusionValue = computed(() => {
  return inclusionDropDownValue.value;
});

const getHasDropdownValue = computed(() => {
  return hasDropDownValue.value;
});

// Match a selected/default entry against a fetched option. Entries may be
// plain names (strings) or option objects keyed on `id`.
const entryMatchesOption = (entry, option) => {
  if (entry == null) return false;
  if (typeof entry === 'string') return entry === option.name;
  return String(entry.id) === String(option.id);
};

let optionsFetchTimeoutId;
let optionsFetchActive = false;

const applyFetchedOptions = (rawOptions) => {
  const options = normalizeMultiselectOptions(rawOptions);
  availableOptions.value = options;
  if (model.value.selected_option === 'any') return;
  // Seeded schema defaults cannot be satisfied when the API returns no
  // choices — clear them so the empty-state message is visible and the
  // condition is not left appearing valid with stale chips.
  if (options.length === 0) {
    if (model.value.selected_value?.length) {
      setValue({ selected_value: [] });
    }
    return;
  }
  // if only one option is available, select it by default
  if (options.length === 1) {
    setValue({ selected_value: options });
    return;
  }
  // The condition-creation flow (generateConditionStep) seeds
  // selected_value with the raw schema default, which may be names
  // (strings like "check in") or partial objects lacking a real id.
  // Reconcile the current selection (or the schema default) against the
  // fetched options so each entry becomes a full option object the select
  // can match and persist. Unmatched entries are kept to avoid dropping
  // previously-saved values.
  const current = model.value.selected_value?.length
    ? model.value.selected_value
    : props.schema.default?.value;
  if (!current?.length) return;

  let needsUpdate = false;
  const reconciled = current.map((entry) => {
    const match = options.find((option) => entryMatchesOption(entry, option));
    if (match && !isEqual(match, entry)) needsUpdate = true;
    return match ?? entry;
  });

  if (needsUpdate) setValue({ selected_value: reconciled });
};

onBeforeMount(() => {
  isLoadingOptions.value = true;
  optionsFetchSettled.value = false;
  optionsFetchActive = true;

  // Soft timeout: unblock loading UI, but still apply a late successful
  // response so a slow bridge cannot leave the field stuck empty.
  optionsFetchTimeoutId = window.setTimeout(() => {
    isLoadingOptions.value = false;
    optionsFetchSettled.value = true;
  }, OPTIONS_FETCH_TIMEOUT_MS);

  fetchMultiselectOptions(props.schema, props.templateUuid)
    .then((rawOptions) => {
      if (!optionsFetchActive) return;
      applyFetchedOptions(rawOptions);
    })
    .catch((error) => {
      if (!optionsFetchActive) return;
      // TODO: need a better way to notify user when the options are not available
      console.error(error);
      availableOptions.value = [];
      // Do not clear selected_value on fetch failure — a transient bridge or
      // network error must not wipe persisted condition selections.
      // Successful empty responses still clear seeds in applyFetchedOptions.
    })
    .finally(() => {
      if (optionsFetchTimeoutId !== undefined) {
        window.clearTimeout(optionsFetchTimeoutId);
        optionsFetchTimeoutId = undefined;
      }
      if (!optionsFetchActive) return;
      isLoadingOptions.value = false;
      optionsFetchSettled.value = true;
    });
});

onBeforeUnmount(() => {
  optionsFetchActive = false;
  if (optionsFetchTimeoutId !== undefined) {
    window.clearTimeout(optionsFetchTimeoutId);
    optionsFetchTimeoutId = undefined;
  }
});

const setValue = (patch = {}) => {
  const updatedValue = { ...model.value, ...patch };
  emit('input', updatedValue);
  emit('update:modelValue', updatedValue);
};

const shouldShowChoicesSlideOut = (event) => {
  event.preventDefault();
  event.stopPropagation();
  if (!choices.value.length) return;
  isChoicesSidebarShown.value = true;
};

/**
 * {
    "value": {
        "type": "multiselect",
        "step": 3,
        "external_id": "location_id2",
        "selected_option": "any",
        "selected_value": [],
    },
    "schema": {
        "name": "At which location?",
        "step": 3,
        "type": "multiselect",
        "api_url": "https://0dc0e83e-9a24-4560-b8b1-ce6533c85f42.mock.pstmn.io/vendor/webhook/list",
        "default": {
            "option": "include",
            "value": [{ "name": "option 1", id: 1 }]
        },
        "external_id": "location_id2"
    }
}
 */
</script>

<style scoped>
.multiselect-field-container {
  display: inline-flex;
  align-items: center;
  gap: 0.75rem;
  flex: 1;
  .inclusion-options-select {
    width: 13.75rem;
  }
  .has-options-select {
    width: 13.75rem;
  }

  .multiselect-field {
    position: relative;
    flex: 1;
    .options-loader {
      position: absolute;
      right: 2.5rem;
      top: 1rem;
    }
    .no-options-available {
      color: var(--xpl-color-gray-600, #6a6d7d);
      font-size: 0.875rem;
      line-height: 1.25rem;
      white-space: nowrap;
    }
  }
}
.hide {
  display: none;
}
</style>
