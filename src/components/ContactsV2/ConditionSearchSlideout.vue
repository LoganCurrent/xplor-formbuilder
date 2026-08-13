<template>
  <div>
    <ApolloSlideOut
      :is-open="isSearchShown"
      :show-footer="true"
      :backdrop="true"
      @isOpenChange="handleConditionSearchSlideout"
    >
      <!-- Header Content -->
      <template #title>
        <slot name="title">Condition Search</slot>
      </template>

      <!-- Search Section -->
      <template #search>
        <div class="searchContainer">
          <XplSearch placeholder="Search" v-model="query" />
        </div>
      </template>

      <!-- Main Body Content -->
      <template #content>
        <div class="search-info" v-if="query">
          Searching for: "{{ query }}" - Found: {{ filteredCount }} Conditions!
        </div>
        <div class="condition-search-content">
          <div class="selected-bar">
            <span>
              {{ selectedConditionUuid ? '1 Selected' : 'None Selected' }}
            </span>
            <button
              class="clear-link"
              :class="{ 'has-selection': !!selectedConditionUuid }"
              @click="clearSelection"
            >
              Clear
            </button>
          </div>
          <xpl-divider v-if="!query || filteredCount > 0" />

          <div v-if="!query || filteredCount > 0" class="accordion-list">
            <ApolloAccordion
              v-for="group in filteredGroups"
              :key="group.title"
              :header="group.title"
              :initial-expanded="true"
            >
              <template #content>
                <ApolloRadioGroup
                  :choices="group.options"
                  v-model="selectedConditionUuid"
                  :name="radioGroupUid"
                />
              </template>
            </ApolloAccordion>
          </div>
        </div>
      </template>

      <!-- Footer Content -->
      <template #primary>
        <ApolloButton
          @click="handleSelectedCondition"
          :disabled="!selectedConditionUuid"
        >
          Select Condition
        </ApolloButton>
      </template>
      <template #secondary>
        <ApolloButton variant="secondary" @click="cancelSelectedCondition">
          Cancel
        </ApolloButton>
      </template>
    </ApolloSlideOut>
  </div>
</template>

<script setup>
import { ref, computed, watch, inject } from 'vue';
import ApolloSlideOut from '../lib/ApolloSlideOut.vue';
import ApolloButton from '../lib/ApolloButton.vue';
import XplSearch from '../lib/XplSearch.vue';
import ApolloRadioGroup from '../lib/ApolloRadioGroup.vue';
import ApolloAccordion from '../lib/ApolloAccordion.vue';
const { addToast } = inject('toastService');

const emit = defineEmits(['update:modelValue', 'update:isSearchShown']);

const props = defineProps({
  conditions: {
    type: Object,
    required: true,
  },
  modelValue: {
    type: String,
    default: undefined,
  },
  isSearchShown: {
    type: Boolean,
    default: false,
  },
});

const query = ref('');
const selectedConditionUuid = ref(null);
const radioGroupUid = Math.random()
  .toString(36)
  .substring(2, 2 + 8);

// Convert conditions object to array
const rawConditions = computed(() => Object.values(props.conditions));

watch(
  [() => props.modelValue, () => props.isSearchShown],
  () => {
    if (props.isSearchShown) {
      selectedConditionUuid.value = props.modelValue || null;
    }
  },
  { immediate: true }
);

// Group conditions by category
const groupedConditions = computed(() => {
  const groups = {};
  rawConditions.value.forEach((condition) => {
    const categoryName =
      condition.category_id === null || condition.category === 'All'
        ? 'Uncategorized'
        : condition.category;
    if (!groups[categoryName]) groups[categoryName] = [];
    // Spread first: condition objects from the API may include `value`, which would
    // overwrite label/value if spread after (breaks ApolloRadio, which requires value).
    const radioValue = condition.name ?? String(condition.template_uuid ?? '');
    groups[categoryName].push({
      ...condition,
      label: radioValue,
      value: condition.template_uuid,
    });
  });
  return Object.entries(groups)
    .map(([title, options]) => ({
      title,
      options: options.sort((a, b) => a.label.localeCompare(b.label)),
    }))
    .sort((a, b) => a.title.localeCompare(b.title));
});

// Filter groups based on search query
const filteredGroups = computed(() => {
  if (!query.value) return groupedConditions.value;
  const q = query.value.toLowerCase();
  return groupedConditions.value
    .map((group) => ({
      ...group,
      options: group.options.filter((opt) =>
        opt.label.toLowerCase().includes(q)
      ),
    }))
    .filter((group) => group.options.length > 0);
});

// Total count of matches
const filteredCount = computed(() =>
  filteredGroups.value.reduce((sum, g) => sum + g.options.length, 0)
);

const clearSelection = () => {
  selectedConditionUuid.value = null;
};

const handleConditionSearchSlideout = (e) => {
  if (!e) {
    emit('update:isSearchShown', false);
  }
};

const cancelSelectedCondition = () => {
  emit('update:isSearchShown', false);
};

const handleSelectedCondition = () => {
  if (selectedConditionUuid.value) {
    // Find the condition by uuid and get its details
    const condition = props.conditions[selectedConditionUuid.value];
    if (condition) {
      // Emit the condition name to update the parent's v-model (selectedCondition expects name)
      emit('update:modelValue', condition.template_uuid);
      addToast({
        variant: 'success',
        title: 'Selected condition updated successfully!',
      });
    }
  }
  // Close the slideout
  emit('update:isSearchShown', false);
};
</script>

<style scoped>
.searchContainer {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  margin-top: 1rem;
}

.selected-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 0.5rem 0.5rem;
  font-size: 0.85rem;
  color: #6a6d7d;
}

.accordion-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.clear-link {
  background: none;
  border: none;
  color: #6a6d7d;
  cursor: pointer;
  font-size: 0.9rem;
  text-decoration: underline;
  transition: color 0.2s ease;
}

.clear-link:hover {
  color: #6a6d7d;
}

.clear-link.has-selection {
  color: #6923f4;
}

.clear-link.has-selection:hover {
  color: #6923f4;
}

.clear-link:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  pointer-events: none;
}

.search-info {
  font-size: 0.8rem;
  color: #666;
  padding: 0.5rem;
  border-radius: 4px;
  width: 100%;
}

::v-deep .xpl-accordion .xpl-accordion-header--size-1 {
  font-size: var(--xpl-size-font-title-8);
  font-weight: 600;
}

::v-deep .xpl-accordion .xpl-accordion-content {
  padding: 0rem;
}

::v-deep .xpl-accordion .xpl-checkbox-radio-container {
  gap: 1rem;
}

::v-deep .xpl-choicelist-container {
  padding: 0.2rem 0rem;
}
</style>

<style>
xpl-slideout.slideoutContainer .slideout .header .searchContainer {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  width: 100%;
  margin-top: 1rem;
}

xpl-slideout.slideoutContainer .slideout .header .searchContainer .search-bar {
  width: 100%;
  max-width: 100%;
  margin-bottom: 0;
}

xpl-slideout.slideoutContainer
  .slideout
  .content:has(.condition-search-content) {
  padding: 0.75rem 1rem 1rem;
}

.condition-search-content > xpl-divider {
  margin-bottom: 0;
}
</style>
