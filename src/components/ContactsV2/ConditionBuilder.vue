<template>
  <div
    data-testid="condition-builder"
    class="condition-builder-container"
    v-loading="isLoading"
  >
    <template v-for="(rule, index) in appliedRules">
      <ConditionCard
        :conditions="availableConditions"
        :categories="conditionCategories"
        v-model="appliedRules[index]"
        @onDelete="onDeleteCondition(index)"
        v-if="!isLoading"
        :key="rule.uid"
      />
      <div
        v-if="
          !isLoading &&
          index < appliedRules.length - 1 &&
          appliedRules[index].condition !== null
        "
        class="divider-container"
      >
        <button class="and-button">AND</button>
        <div class="divider-line"></div>
      </div>
    </template>

    <button
      v-if="!isLoading && !emptyConditionExists"
      data-testid="add-condition-button"
      @click="addNewCondition"
      class="add-condition-button"
    >
      <ApolloIcon icon="plus" :size="14" />Add New Condition
    </button>
  </div>
</template>

<script setup>
import ConditionCard from './ConditionCard.vue';
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import {
  getCategorizedConditions,
  updateSegmentConditions,
  validateRules,
} from '@/api/uia-segments.api';
import SegmentActions from './SegmentActions.enum';
import { useRoute, useRouter } from '@/utils/vue3-upgrade';
import { inject } from 'vue';
import ApolloIcon from '../lib/ApolloIcon.vue';

const props = defineProps({
  segment: {
    type: Object,
    required: true,
  },
});
const emit = defineEmits(['update:actions', 'refreshSegment']);
const appliedRules = ref([]);
const isLoading = ref(false);
const isUpdating = ref(false);
const availableConditions = ref({});
const conditionCategories = ref({});
const { addToast } = inject('toastService');
const router = useRouter();
const route = useRoute();

const createNewDraftRule = () => ({
  uid: Math.random()
    .toString(36)
    .substring(2, 2 + 8),
  condition: null,
});

const setAction = (action) =>
  router.push({ query: { ...route.query, action } });

const retrieveAvailableConditions = async () => {
  isLoading.value = true;
  const { conditions, categories } = await getCategorizedConditions();
  availableConditions.value = conditions;
  conditionCategories.value = categories;
  isLoading.value = false;
  return availableConditions.value;
};

const onDeleteCondition = (ruleIndex) => {
  const rules = [...appliedRules.value];
  rules.splice(ruleIndex, 1);
  // when all the rules are deleted, put a new draft rule (default behavior)
  if (!rules.length) rules.push(createNewDraftRule());
  appliedRules.value = rules;
};

const addNewCondition = () =>
  (appliedRules.value = [...appliedRules.value, createNewDraftRule()]);

const isSaveDisabled = computed(() => !validateRules(appliedRules.value));
const emptyConditionExists = computed(() =>
  appliedRules.value.some(({ condition }) => condition === null)
);

const updateConditions = async () => {
  try {
    isUpdating.value = true;
    const rule = appliedRules.value
      .filter(({ condition }) => condition !== null)
      .map(({ condition }) => ({ condition }));
    await updateSegmentConditions(props.segment.id, rule);
    emit('refreshSegment', { waitForBackfill: true });
    addToast({
      title: 'Segment Saved',
      caption:
        'Please wait while we load contacts. This may take up to 5 minutes.',
      variant: 'success',
    });
    setAction(SegmentActions.OVERVIEW);
  } catch (error) {
    addToast({
      title: 'Error updating segment',
      caption: error,
      variant: 'warning',
    });
  } finally {
    isUpdating.value = false;
  }
};

const updateActionState = (actions) => {
  emit('update:actions', {
    type: SegmentActions.CONDITION_BUILDER,
    ...actions,
  });
};

watch(isUpdating, (isLoading) => updateActionState({ isLoading }));
watch(isSaveDisabled, (isDisabled) => updateActionState({ isDisabled }));

onMounted(() => {
  retrieveAvailableConditions();
  if (props.segment.rule?.length) {
    appliedRules.value = [...props.segment.rule]
      .filter((rule) => rule.condition.vendor_condition_template_uuid)
      .map((rule) => {
        return {
          ...rule,
          uid: createNewDraftRule().uid,
        };
      });
  } else addNewCondition();

  updateActionState({
    isDisabled: isSaveDisabled.value,
    saveCallback: updateConditions,
  });
});

onUnmounted(() => {
  // cleanup, so that we don't have invalid dangling callbacks
  updateActionState({
    isDisabled: true,
    isLoading: false,
    saveCallback: () => {},
  });
});
</script>

<style scoped>
.condition-builder-container {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
  flex: 1;
}

.add-condition-button {
  display: flex;
  padding: 1.5rem;
  width: 100%;
  align-items: center;
  gap: 0.31rem;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.5rem;
  border: 1px solid var(--xpl-color-gray-400);
  background: #ffffff;
  color: var(--xpl-color-secondary-lm);
}

.add-condition-button:hover {
  background: var(--xpl-color-secondary-bg-lm);
  cursor: pointer;
  transition: all 0.5s ease;
}

.divider-container {
  display: flex;
  align-items: center;
  width: 100%;
  height: 56px;
  gap: 4rem;
}

.and-button {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  padding: 1rem;
  background: #ffffff;
  border: 1px solid var(--xpl-color-border-default, #e1e2e8);
  background: #fff;
  border-radius: 0.5rem;
  font-weight: 600;
  font-size: 0.875rem;
  color: var(--xpl-color-text-badge-default, #201e29);
  letter-spacing: 0.03125rem;
}

.divider-line {
  flex: 1;
  height: 1px;
  background-color: #bcbcbc;
}
</style>
