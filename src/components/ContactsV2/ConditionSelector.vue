<template>
  <div ref="containerRef" class="condition-selector-container">
    <ApolloSelect
      class="drop"
      :placeholder="'Select Category'"
      :choices="categoryChoices"
      v-model="selectedCategory"
      style="min-width: 190px"
    />

    <ApolloSelect
      v-if="selectedCategory"
      :placeholder="'Select Condition'"
      :choices="conditionChoices"
      v-model="selectedCondition"
      style="min-width: 190px"
    />
    <ApolloButton
      class="xpl-button condition-search"
      variant="secondary"
      @click="isSearchShown = true"
    >
      <ApolloIcon icon="magnifier" />
      Search All Conditions
    </ApolloButton>

    <ConditionSearchSlideout
      :conditions="conditions"
      v-model="selectedCondition"
      v-model:isSearchShown="isSearchShown"
    />
  </div>
</template>

<script setup>
import ApolloSelect from '@/components/lib/ApolloSelect.vue';
import ApolloButton from '@/components/lib/ApolloButton.vue';
import { computed, nextTick, onMounted, ref, watch } from 'vue';
import ApolloIcon from '../lib/ApolloIcon.vue';
import ConditionSearchSlideout from './ConditionSearchSlideout.vue';

const props = defineProps({
  conditions: {
    type: Object,
    required: true,
  },
  categories: {
    type: Object,
    required: true,
  },
  modelValue: { default: null },
});

const emits = defineEmits(['update:modelValue']);

const isSearchShown = ref(false);

// currently selected condition
const activeCondition = computed(() => props.modelValue ?? null);
const selectedCategory = ref(null);

// when the uuid (or condition-name) updates, we want to update the category as well
watch(
  activeCondition,
  () => (selectedCategory.value = activeCondition.value?.category || null),
  { immediate: true }
);

// uuid of the selected condition
const selectedCondition = computed({
  get: () => activeCondition.value?.template_uuid || null,
  set: (conditionTemplateUuid) => {
    const condition = props.conditions[conditionTemplateUuid];
    if (condition) onConditionSelect(condition);
  },
});

// condition category choices array
const categoryChoices = computed(() =>
  Object.values(props.categories)
    .map(({ category }) => ({
      label: category,
      value: category,
    }))
    .sort((a, b) => a.label.localeCompare(b.label))
);

// condition choices filtered based on selected category
const conditionChoices = computed(() =>
  Object.values(props.conditions)
    .filter(({ category }) => category === selectedCategory.value)
    .map(({ name, template_uuid }) => ({ label: name, value: template_uuid }))
    .sort((a, b) => a.label.localeCompare(b.label))
);

const onConditionSelect = (condition) => {
  emits('update:modelValue', condition);
};

const containerRef = ref(null);

onMounted(async () => {
  await nextTick();

  if (categoryChoices.value.length > 0 && !activeCondition.value) {
    setTimeout(() => {
      if (containerRef.value) {
        const xplSelect = containerRef.value.querySelector('xpl-select.drop');
        if (xplSelect) {
          const triggerButton = xplSelect.querySelector('.xpl-select__trigger');
          if (triggerButton) {
            triggerButton.click();
          } else {
            const button = xplSelect.querySelector('button[type="button"]');
            if (button) {
              button.click();
            }
          }
        }
      }
    }, 100);
  }
});
</script>

<style scoped>
.condition-selector-container {
  display: flex;
  align-items: center;
  gap: 1rem;

  xpl-select {
    flex: 1;
  }
  :deep.condition-search button {
    color: var(--xpl-color-secondary-lm);
  }
}
</style>
