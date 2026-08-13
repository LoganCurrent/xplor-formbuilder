<template>
  <ConditionCardSkeleton v-if="isTemplateLoading" />
  <div v-else class="condition-builder-card">
    <div class="condition-card-header">
      <span class="rule-title">
        <template v-if="selectedCondition">
          <span class="category-name">
            {{ selectedCondition.category }}
          </span>
          <div class="vertical-divider"></div>
          <span>
            {{ selectedCondition.name }}
          </span>
        </template>

        <template v-else> Condition </template>
      </span>

      <div class="condition-card-actions">
        <ConfirmPopover
          actionText="Reset"
          message="Reset this condition to start over and choose a new one"
          :actionCallback="resetCondition"
          preferenceName="condition-reset-confirm"
        >
          <ApolloButton
            variant="secondary"
            size="xs"
            :disabled="!selectedCondition"
          >
            <ApolloIcon icon="arrow-rotate-anticlockwise-1" /> Reset
          </ApolloButton>
        </ConfirmPopover>

        <ConfirmPopover
          actionType="warning"
          actionText="Remove"
          message="Are you sure you want to remove this condition?"
          :actionCallback="deleteCondition"
        >
          <ApolloButton variant="secondary" size="xs">
            <ApolloIcon icon="trash" /> Remove
          </ApolloButton>
        </ConfirmPopover>
      </div>
    </div>
    <xpl-divider></xpl-divider>

    <div
      v-if="selectedCondition && conditionSteps.length > 0 && conditionSchema"
      class="uia-condition-steps"
    >
      <div
        class="uia-condition-row"
        v-for="step in conditionStepsVisible"
        :key="step.external_id"
      >
        <span class="uia-field-label">
          <template v-if="conditionSchema[step.external_id].optional"
            >and</template
          >
          {{
            conditionSchema[step.external_id].prefix ||
            conditionSchema[step.external_id].name
          }}
        </span>
        <div class="uia-field-input">
          <SelectField
            v-if="step.type === FieldTypes.SELECT"
            :schema="conditionSchema[step.external_id]"
            :modelValue="step"
            @update:modelValue="updateStep(step.external_id, $event)"
          />
          <CountField
            v-if="step.type === FieldTypes.COUNT"
            :schema="conditionSchema[step.external_id]"
            :modelValue="step"
            @update:modelValue="updateStep(step.external_id, $event)"
          />
          <MultiselectField
            v-if="step.type === FieldTypes.MULTI_SELECT"
            :schema="conditionSchema[step.external_id]"
            :modelValue="step"
            @update:modelValue="updateStep(step.external_id, $event)"
            :templateUuid="selectedCondition.template_uuid"
          />
          <TimeframeField
            v-if="step.type === FieldTypes.TIMEFRAME"
            :modelValue="step"
            @update:modelValue="updateStep(step.external_id, $event)"
            :schema="conditionSchema[step.external_id]"
          />
          <ExistenceField
            v-if="step.type === FieldTypes.EXISTENCE"
            :schema="conditionSchema[step.external_id]"
            :modelValue="step"
            @update:modelValue="updateStep(step.external_id, $event)"
          />
          {{ conditionSchema[step.external_id].suffix }}
        </div>
        <div class="uia-field-controls">
          <ConfirmPopover
            v-if="conditionSchema[step.external_id].optional"
            actionType="warning"
            actionText="Remove"
            message="Are you sure you want to remove this step?"
            :actionCallback="() => onDeleteStep(step.external_id)"
          >
            <ApolloButton variant="tertiary" state="warning" size="xs">
              <ApolloIcon icon="trash" />
            </ApolloButton>
          </ConfirmPopover>
        </div>
      </div>

      <div class="uia-condition-row" v-if="optionalStepOptions.length">
        <span class="uia-field-label">and</span>
        <div class="uia-field-input optional-step-add-filter">
          <button
            class="optional-step-add-button"
            @click="isFilterDropdownOpen = !isFilterDropdownOpen"
          >
            <xpl-icon icon="sliders-3"></xpl-icon>
            Add new filter
          </button>

          <ApolloDropdown
            :isOpen="isFilterDropdownOpen"
            :closeOnSelect="true"
            @isOpenChange="(isOpen) => (isFilterDropdownOpen = isOpen)"
          >
            <ApolloDropdownOption
              v-for="option in optionalStepOptions"
              :key="option.value"
              :value="option.value"
              :isSelected="false"
              @click="onAddingOptionalStep(option.value)"
            >
              {{ option.label }}
            </ApolloDropdownOption>
          </ApolloDropdown>
        </div>
        <div class="uia-field-controls"></div>
      </div>
    </div>

    <ConditionSelector
      v-else
      v-model="selectedCondition"
      :conditions="conditions"
      :categories="categories"
    />
  </div>
</template>

<script setup>
import { computed, inject, onBeforeMount, ref } from 'vue';
import ConditionCardSkeleton from './ConditionCardSkeleton.vue';
import ConditionSelector from './ConditionSelector.vue';
import SelectField from './ConditionFields/SelectField.vue';
import ApolloButton from '../lib/ApolloButton.vue';
import ApolloIcon from '../lib/ApolloIcon.vue';
import ConfirmPopover from './ConfirmPopover.vue';
import CountField from './ConditionFields/CountField.vue';
import MultiselectField from './ConditionFields/MultiselectField.vue';
import {
  generateConditionPayload,
  generateConditionStep,
  getConditionTemplate,
  FieldTypes,
} from '@/api/uia-segments.api';
import ApolloDropdown from '../lib/ApolloDropdown.vue';
import ApolloDropdownOption from '../lib/ApolloDropdownOption.vue';
import TimeframeField from './ConditionFields/TimeframeField.vue';
import ExistenceField from './ConditionFields/ExistenceField.vue';

const props = defineProps({
  modelValue: { type: Object, default: () => ({}) },
  conditions: {
    required: true,
    type: Object,
    validator: (x) => Object.keys(x).length > 0,
  },
  categories: {
    required: true,
    type: Object,
    validator: (x) => Object.keys(x).length > 0,
  },
});
const emit = defineEmits(['onDelete', 'input', 'update:modelValue']);
const isFilterDropdownOpen = ref(false);

const selectedCondition = computed({
  get() {
    const conditionUuid =
      props.modelValue.condition?.vendor_condition_template_uuid;
    return conditionUuid ? props.conditions[conditionUuid] : null;
  },
  set(newCondition) {
    loadNewCondition(newCondition);
  },
});

const conditionSteps = computed(() => props.modelValue.condition?.steps || []);

const conditionStepsVisible = computed(() =>
  conditionSteps.value.filter((step) => {
    const schema = conditionSchema.value?.[step.external_id];
    return schema && schema.hidden !== true;
  })
);

const conditionSchema = ref(null);
const isTemplateLoading = ref(false);
const { addToast } = inject('toastService');

const updateCondition = (condition) => {
  const rule = { ...props.modelValue, condition };
  emit('update:modelValue', rule);
};

const updateStep = (externalId, nextStep) => {
  if (!props.modelValue.condition) return;
  const condition = { ...props.modelValue.condition };
  condition.steps = conditionSteps.value.map((step) =>
    step.external_id === externalId ? nextStep : step
  );
  updateCondition(condition);
};

const loadConditionTemplate = async (conditionMetadata) => {
  const { template_uuid: templateUuid, version_uuid: versionUuid } =
    conditionMetadata;
  if (!(templateUuid && versionUuid)) return;

  try {
    isTemplateLoading.value = true;
    const conditionTemplate = await getConditionTemplate({
      templateUuid,
      versionUuid,
    });
    const { condition_template_version } = conditionTemplate;
    conditionSchema.value = Object.fromEntries(
      condition_template_version.steps.map((step) => [step.external_id, step])
    );
    return conditionTemplate;
  } catch (error) {
    addToast({
      title: 'Failed to load condition template',
      caption: error.message,
      variant: 'warning',
    });
  } finally {
    isTemplateLoading.value = false;
  }
};

const loadNewCondition = async (conditionMetadata) => {
  const conditionTemplate = await loadConditionTemplate(conditionMetadata);
  if (!conditionTemplate) return;
  const condition = generateConditionPayload(conditionTemplate);
  updateCondition(condition);
};

const deleteCondition = () => emit('onDelete');
const resetCondition = () => updateCondition(null);

const optionalStepOptions = computed(() =>
  Object.values(conditionSchema.value || {})
    .filter(
      (schema) =>
        schema.optional === true &&
        schema.hidden !== true &&
        !conditionStepsVisible.value.some(
          (step) => step.external_id === schema.external_id
        )
    )
    .map((schema) => ({
      label: schema.name,
      value: schema.external_id,
    }))
);

const onAddingOptionalStep = (externalId) => {
  const stepSchema = conditionSchema.value[externalId];
  const newStep = generateConditionStep(stepSchema);
  if (!newStep) return;
  const condition = { ...props.modelValue.condition };
  condition.steps = [...conditionSteps.value, newStep];
  updateCondition(condition);
  isFilterDropdownOpen.value = false;
};

const onDeleteStep = (externalId) => {
  const condition = { ...props.modelValue.condition };
  condition.steps = conditionSteps.value.filter(
    (step) => step.external_id !== externalId
  );
  updateCondition(condition);
};

onBeforeMount(async () => {
  if (selectedCondition.value) {
    const conditionTemplate = await loadConditionTemplate(
      selectedCondition.value
    );
    // If the condition exists but doesn't have steps, generate them
    if (!props.modelValue.condition?.steps?.length && conditionTemplate) {
      const condition = generateConditionPayload(conditionTemplate);
      updateCondition(condition);
    }
  }
});
</script>

<style scoped>
@import './ConditionCard.css';

.condition-builder-card {
  .condition-card-header .rule-title .vertical-divider {
    height: 0.55rem;
    width: 0.073rem;
    background-color: var(--xpl-color-gray-600);
  }

  .condition-card-actions xpl-button {
    display: block;
    line-height: 1;
  }
}

.optional-step-add-filter {
  position: relative;
  width: 100%;
}

.optional-step-add-button {
  background: transparent;
  border: 1px solid var(--xpl-color-gray-400);
  border-radius: 0.375rem;
  height: 2.75rem;
  padding: 0.375rem 0.875rem;
  color: var(--xpl-color-action-primary-lm);
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
}
</style>
